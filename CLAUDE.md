# 🤖 CRM System - Claude Code Instructions

> **버전**: v2.8.0 (보안 강화 + 성능 최적화 + CRUD 관통 테스트)
> **최종 수정일**: 2026-04-01
> **🚨 중요**: 시스템 프롬프트 및 모든 답변, 주석 생성을 포함하여 사용자와의 모든 상호작용은 반드시 "한국어(Korean)"로만 진행하세요.

## 🎯 프로젝트 개요

엔터프라이즈급 고객 관리 시스템(CRM)으로, 상담사 자동 배정, 상담 이력 관리, 결제/정산 처리를 통합 제공합니다.
Aurora Dark Theme와 GAS CRM UI 패턴을 적용한 현대적인 Next.js 애플리케이션입니다.

## 🔧 기술 스택

| 분류 | 기술 | 버전 | 설명 |
|------|------|------|------|
| **Framework** | Next.js | 16.x | App Router, RSC, Server Actions |
| **Database** | PostgreSQL | 16+ | Prisma ORM 5.x |
| **Auth** | NextAuth.js | v4 | Credentials 기반 인증 |
| **Styling** | Tailwind CSS | 4.x | Aurora Dark Theme |
| **Font** | SUIT | Variable | 한국어 최적화 타이포그래피 |
| **Testing** | Playwright / Vitest | Latest | E2E / Unit 테스트 |
| **Deployment** | Docker Compose | Latest | Nginx + SSL |

## 📁 프로젝트 구조 (Project Structure)
```text
crm-system/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/    # NextAuth 엔드포인트
│   │   │   ├── consultants/
│   │   │   │   ├── route.ts           # GET(목록) / POST(생성)
│   │   │   │   └── [id]/
│   │   │   │       ├── route.ts       # PATCH(수정) / DELETE
│   │   │   │       └── customers/route.ts  # 조교별 고객 목록
│   │   │   ├── customers/
│   │   │   │   ├── route.ts           # GET(목록) / POST(생성)
│   │   │   │   ├── export/route.ts    # CSV 내보내기
│   │   │   │   └── [id]/
│   │   │   │       ├── route.ts       # GET / PATCH / DELETE
│   │   │   │       └── logs/route.ts  # 상담이력 GET/POST
│   │   │   ├── audit/route.ts         # 감사로그 조회
│   │   │   ├── settlements/
│   │   │   │   ├── route.ts
│   │   │   │   ├── mine/route.ts
│   │   │   │   └── [id]/confirm/route.ts
│   │   │   ├── webhooks/
│   │   │   │   ├── stripe/route.ts    # Stripe 웹훅
│   │   │   │   └── linkcell/route.ts  # Linkcell 웹훅
│   │   │   └── referral/route.ts
│   │   ├── dashboard/
│   │   │   ├── layout.tsx             # 사이드바 + 공통 레이아웃
│   │   │   ├── page.tsx               # 대시보드 홈
│   │   │   ├── customers/
│   │   │   │   ├── page.tsx           # 고객 목록 (검색·필터·페이징)
│   │   │   │   └── [id]/page.tsx      # 고객 상세(직접 URL 접근 시)
│   │   │   ├── consultants/page.tsx   # 조교 목록 (관리자 전용)
│   │   │   ├── audit/page.tsx         # 감사로그 (관리자 전용)
│   │   │   ├── settlements/
│   │   │   │   ├── page.tsx           # 정산 목록 (관리자)
│   │   │   │   └── mine/page.tsx      # 내 정산 (조교)
│   │   │   ├── referral/page.tsx      # 레퍼럴 현황
│   │   │   └── settings/page.tsx      # 계정 설정
│   │   ├── login/page.tsx
│   │   ├── ref/[code]/page.tsx        # 레퍼럴 랜딩
│   │   └── payment/success/page.tsx
│   ├── components/
│   │   ├── CustomerDetailModal.tsx    # 고객 상세 슬라이드 패널
│   │   ├── CustomerDetailTabs.tsx     # 4개 탭 오케스트레이터 (탭별 dynamic import)
│   │   ├── tabs/                      # 탭 컴포넌트 (v2.7.0 분할)
│   │   │   ├── ConsultationTab.tsx    # 📞 고객상담 탭
│   │   │   ├── PreparationTab.tsx     # ✅ 준비사항 탭
│   │   │   ├── NotesTab.tsx           # 💬 특이사항 탭
│   │   │   └── SettingsTab.tsx        # ⚙️ 비고 탭
│   │   ├── CustomerTable.tsx          # 고객 목록 테이블 (ID/버전/멤버십 컬럼 추가)
│   │   ├── CustomerSearchFilter.tsx   # 검색·필터 바 (시간대 필터 개선)
│   │   ├── ConsultantList.tsx         # 조교 목록 레이아웃 + 생성 폼
│   │   ├── ConsultantCard.tsx         # 개별 조교 카드 (v2.7.0 분할)
│   │   ├── ConsultantPasswordReset.tsx # 비밀번호 변경 (v2.7.0 분할)
│   │   ├── ConsultantCustomerList.tsx # 담당 고객 목록 (v2.7.0 분할)
│   │   ├── Pagination.tsx             # 공통 페이지네이션 컴포넌트
│   │   ├── AddCustomerModal.tsx       # 고객 수동 등록 모달
│   │   ├── ConsultationForm.tsx       # 상담이력 입력 폼
│   │   ├── CheckboxGroup.tsx          # 다중선택 체크박스
│   │   ├── AuditLogList.tsx           # 감사로그 테이블 (변경내용 인라인)
│   │   ├── SettlementFilter.tsx       # 정산 필터 (조교·월·상태, z-index 수정)
│   │   ├── SettlementActions.tsx      # 정산 상태 변경 버튼
│   │   ├── BulkConfirmButton.tsx      # 정산 일괄확정
│   │   └── ...
│   ├── lib/
│   │   ├── prisma.ts                  # Prisma 클라이언트 싱글톤
│   │   ├── auth.ts                    # NextAuth authOptions
│   │   ├── auth-guard.ts              # requireAuth/requireAdmin/requireConsultantOwnership
│   │   ├── audit.ts                   # logAudit() 헬퍼
│   │   ├── rate-limit.ts              # 인메모리 Rate Limiter (v2.7.0)
│   │   ├── env-check.ts              # 환경변수 검증 (v2.7.0)
│   │   ├── api-error.ts              # 표준 에러 응답 헬퍼 (v2.7.0)
│   │   └── settlement.ts              # calcSettleAt, calcIncentiveAmount
│   ├── i18n/                          # next-intl 설정
│   └── __tests__/                     # Vitest 단위 테스트 (278개)
│       ├── consultants.test.ts        # 조교 CRUD (32개)
│       ├── customer-create.test.ts    # 고객 생성 (16개)
│       ├── input-validation.test.ts   # 고객 PATCH 검증 (56개)
│       ├── csv-export.test.ts         # CSV 내보내기 (18개)
│       ├── settlement-status.test.ts  # 정산 상태 전이 (11개)
│       ├── consultant-customers.test.ts # 조교별 고객 (8개)
│       ├── webhook-security.test.ts   # 웹훅 보안 (56개)
│       ├── consultation-logs.test.ts  # 상담 로그 (8개)
│       ├── auth-guard.test.ts         # 인증 가드 (11개)
│       ├── idor-prevention.test.ts    # IDOR 방지 (14개)
│       ├── audit-log.test.ts          # 감사 로그 (5개)
│       ├── settlement.test.ts         # 정산 유틸 (10개)
│       ├── check-user-security.test.ts # check-user 보안 (7개, v2.7.0)
│       ├── rate-limit.test.ts         # Rate Limiter (5개, v2.7.0)
│       ├── rate-limit-cleanup.test.ts # Rate Limiter 메모리 정리 (3개, v2.7.0)
│       ├── env-check.test.ts          # 환경변수 검증 (5개, v2.7.0)
│       ├── api-error.test.ts          # 에러 응답 표준화 (4개, v2.7.0)
│       ├── security-headers.test.ts   # 보안 헤더 (4개, v2.7.0)
│       └── pagination.test.ts         # 페이지네이션 (4개, v2.7.0)
├── e2e/                               # Playwright E2E 테스트 (100+개)
│   ├── customer-modal-tabs.spec.ts    # 모달 4탭 저장→감사로그 관통 (22개)
│   ├── consultant-inline-edit.spec.ts # 조교 편집→감사로그 관통 (12개)
│   ├── complex-scenarios.spec.ts      # 복합 시나리오 (11개)
│   ├── customers.spec.ts             # 고객 관리 UI
│   ├── consultants.spec.ts           # 조교 관리 UI
│   ├── audit-log.spec.ts             # 감사 로그
│   ├── auth.spec.ts                  # 인증 플로우
│   └── webhook.spec.ts              # 웹훅
├── prisma/
│   ├── schema.prisma                  # 모델: User, Customer, Assignment, ConsultationLog, AuditLog, Referral, Payment, Settlement
│   └── migrations/
├── messages/                          # 다국어 번역 (ko.json, en.json)
├── scripts/                           # DB 백업/복원 배치 스크립트
├── nginx/                             # Nginx 리버스 프록시 설정
└── docker*.yml                        # Docker 배포(HTTP, HTTPS) 및 개발 환경
```

## 🎨 디자인 시스템 (v2.0.0)

### Aurora Dark Theme
- **배경**: `#06060A` (메인), `#0B0B0F` (카드)
- **Primary**: `#6366F1` (Indigo)
- **Success**: `#2DD4BF` (Teal)
- **Warning**: `#FBB036` (Amber)
- **글래스모픽**: 반투명 + backdrop-filter blur
- **애니메이션**: Aurora blob 플로팅 효과

### GAS CRM UI 패턴
- **대시보드**: 2×4 그리드 통계 카드
- **드롭다운 필터**: Bootstrap 스타일 셀렉터
- **테이블**: 컬럼 추가 (ID, 버전, 멤버십상태)
- **모달**: 4탭 구조 (기존 5탭에서 간소화)

### 타이포그래피
- **SUIT 폰트**: 한국어 최적화 가변 폰트
- **계층 구조**:
  - H1: text-3xl font-bold
  - H2: text-2xl font-semibold
  - Body: text-sm/base
  - Caption: text-xs

## ⚡ v2.0.0 주요 변경사항

### 추가된 기능
- **Aurora Dark Theme**: 전체 UI 다크 테마 전환
- **GAS CRM 마이그레이션**: 30+ 필드 추가
- **4탭 모달 구조**: 고객 상세 정보 재구성
- **멤버십 상태 관리**: FIRST_PAYMENT/ACTIVE/EXPIRED
- **테이블 컬럼 확장**: ID, 버전, 멤버십 표시

### v2.1.0 변경사항 (2026-03-30)
- **상단 수평 네비게이션**: 좌측 사이드바(w-44) 제거 → 상단 header(h-12) 수평 탭 바
- **전체 글자크기 15px 통일**: `body { font-size: 15px }` + `.text-15 { font-size: 15px !important }`
- **세미나 문자 발송**: `seminarSmsSent` 필드 추가 (DB, API, 테이블, 필터, 토글)
- **전체화면 고객 모달**: 95vw×92vh, 드래그 이동, 닫기 버튼 (조교관리에서도 동일)
- **페이징 제거**: 고객 목록 전체 결과 한번에 노출
- **통계카드 한줄**: 8개 카드 grid-cols-8, 높이 86px
- **감사로그 한글화**: FIELD_LABELS 전체 매핑, boolean/enum 한글 변환
- **다국어 확장**: en.json/ko.json에 테이블 헤더/필터/뱃지 번역 키 대폭 추가
- **세미나 희망일 → 세미나 참석일**: 전체 변경 (6개 파일)
- **DB 테스트 데이터**: 조교 747명 + 고객 50명 한글 이름(3~4글자)

### v2.6.0 변경사항 (2026-03-30)
- **종합 테스트 체계 구축**:
  - Vitest 단위테스트 123 → 246개 (13개 파일): 조교 CRUD, 고객 생성, CSV, 정산 상태, 탭2/3/4 필드 검증
  - Playwright E2E +48개 (3개 신규 + 2개 보강): 모달 4탭 저장→감사로그 관통, 조교 편집→감사로그, 복합 시나리오
- **정산 테스트 데이터**: Payment + Settlement 5건 (조교 5명, PENDING/CONFIRMED/PAID)
- **정산 빈 상태 UI 개선**: 정산 없을 때 조교 현황 테이블(이름+정산 내역 없음) 표시

### v2.7.0 변경사항 (2026-03-31)

#### 보안 강화
- **check-user API 패스워드 해시 노출 제거**: 응답을 `{ found: boolean }`으로 최소화
- **인메모리 Rate Limiter**: 슬라이딩 윈도우 방식, auth 5/분, webhook 30/분, API 60/분
- **API 인증 가드 통일**: settlements/consultants의 getServerSession 직접 호출 → requireAdmin()/requireAuth() 교체
- **CSP unsafe-eval 제거**: XSS 공격 벡터 차단
- **환경변수 시작 시 검증**: DATABASE_URL, NEXTAUTH_SECRET(16자+), NEXTAUTH_URL 필수 검증
- **API 에러 응답 표준화**: 내부 에러 상세를 클라이언트에 노출하지 않고 서버 로그에만 기록
- **Vitest 보안 테스트 +32개**: check-user, rate-limit, env-check, api-error, security-headers

#### 성능 최적화
- **Customer 테이블 인덱스 7개 추가**: status, callStatus, seminarPaid, membershipStatus, deletedAt, createdAt, 복합 인덱스
- **Rate Limiter 메모리 정리**: 5분마다 stale entry 자동 삭제
- **Settlement 쿼리 select 최적화**: include → select로 필요 필드만 조회
- **Consultation logs select 최적화**: 불필요한 필드 조회 방지
- **CSV 내보내기 스트리밍**: 10000개 메모리 로드 → 500건씩 cursor 기반 배치 스트리밍

#### 컴포넌트 분할
- **ConsultantList 분할** (1148줄 → 4개): ConsultantCard, ConsultantPasswordReset, ConsultantCustomerList + React.memo
- **CustomerDetailTabs 분할** (1026줄 → 5개): 탭별 독립 컴포넌트 + next/dynamic lazy load

#### UI 수정
- **정산 조교 드롭다운 z-index 수정**: 조교 선택 시 드롭다운이 아래 테이블에 가려지지 않도록 수정

### v2.8.0 변경사항 (2026-04-01)

#### 보안 강화
- **memo-history IDOR 수정**: requireConsultantOwnership 적용
- **API 레이트 리밋 확대**: customers POST/PATCH/DELETE, consultants POST 추가
- **relatedTarget null 크래시 방지**

#### 성능 최적화
- **검색 쿼리 13개→5개 핵심 필드로 축소**
- **CustomerRow React.memo 적용**
- **미사용 CSS 5개 파일 2,018줄 삭제**
- **모바일 반응형 테이블**

#### UI/UX
- **에러 바운더리 + 스켈레톤 loading.tsx 4개 페이지**
- **탭 전환 "로딩 중" 해결**: dynamic→일반 import, display:none/block
- **감사로그 한글화 보강, 연락처 포맷 수정, 은행명 숫자 차단**

#### 테스트
- **CRUD 관통 테스트 24개**: 조교/고객/감사로그/정산 전 영역
- **교차 로그인 테스트 7개**
- **테스트 데이터**: 조교 12명, 고객 50명(3글자), 정산 17건

### 성능 최적화 (기존)
- **Promise.all()**: 병렬 데이터 페칭
- **React.cache()**: 중복 쿼리 방지
- **동적 임포트**: next/dynamic 코드 스플리팅
- **Prisma select**: include 대신 필요 필드만 선택

### 보안 강화 (기존)
- **관리자 계정**: admin@google.com
- **HMAC 검증**: Linkcell 웹훅 서명
- **Append-only 로그**: DB 트리거 수정 차단
- **RBAC**: ADMIN/CONSULTANT 역할 분리

## 💡 활용해야 할 주요 스킬 (Claude Skills)
이 프로젝트는 `claude-code-harness` 에이전트 및 스킬 세트를 통합하여 운영됩니다. 코드를 수정하거나 기획할 때 다음 스킬을 적극 반영하세요:

1. **`nextjs-frontend-guidelines`**: Next.js App Router, React Server Components 및 클라이언트 훅 사용 시 가이드라인 준수.
2. **`vercel-react-best-practices`**: 상태 관리, 성능 최적화, 컴포넌트 구조화.
3. **`web-design-guidelines` / `frontend-design`**: TailwindCSS 기반의 깔끔하고 현대적인 UI/UX 일관성 유지. 프론트엔드 디자인 스킬 폴더를 적극 참고하세요.
4. **`error-tracking`**: 에러 발생 시 로그를 명확히 남기고(`src/lib/audit.ts` 참조), 안정적인 예외 처리를 따름.

## 🏃‍♂️ 필수 CLI 명령어

### 개발 환경
```bash
npm run dev                    # 개발 서버 시작
npm run build && npm start     # 프로덕션 빌드 테스트
```

### 데이터베이스
```bash
npx prisma migrate dev         # 마이그레이션 실행
npx prisma db seed            # 시드 데이터 생성
npx prisma studio             # DB 관리 GUI
```

### 테스트
```bash
npm run test                  # Unit 테스트 (Vitest)
npx playwright test           # E2E 테스트
npx playwright test --ui      # E2E 테스트 UI 모드
```

### 배포
```bash
docker compose up -d          # 개발 환경
docker compose -f docker-compose.prod.yml up -d  # 프로덕션
```

## ✅ 코드 리뷰 체크리스트

### 필수 확인 사항
- [ ] **트랜잭션 처리**: DB 변경 시 commit/rollback 구현
- [ ] **환경변수**: 새 변수는 `.env.local`과 `.env.example`에 추가
- [ ] **문서 업데이트**: HANDOFF.md, README.md 변경사항 반영
- [ ] **다국어 지원**: 새 페이지는 ko.json, en.json 모두 번역
- [ ] **타입 안정성**: TypeScript strict mode, null 체크
- [ ] **에러 처리**: try-catch, 에러 바운더리, 사용자 피드백

### 아키텍처 검증
- [ ] **컴포넌트 분리**: RSC vs Client Components 적절한 분리
- [ ] **상태 관리**: Zustand, TanStack Query 일관된 사용
- [ ] **코드 재사용**: 공통 컴포넌트/훅 추출
- [ ] **디자인 패턴**: Repository, Service Layer 준수

### 성능 최적화
- [ ] **쿼리 최적화**: N+1 방지, Prisma select 사용
- [ ] **병렬 처리**: Promise.all() 활용
- [ ] **캐싱**: React.cache(), 정적 데이터 캐싱
- [ ] **번들 크기**: 동적 임포트, tree shaking

### 보안 검토
- [ ] **인증/인가**: NextAuth 세션 검증, RBAC 적용
- [ ] **입력 검증**: Zod 스키마, SQL injection 방지
- [ ] **CSRF/XSS**: 토큰 검증, 입력값 sanitization
- [ ] **민감정보**: 환경변수 사용, 로그 마스킹

## 📡 주요 API 엔드포인트

### 인증 (Authentication)
| 경로 | 메서드 | 설명 | 권한 |
|------|--------|------|------|
| `/api/auth/[...nextauth]` | * | NextAuth 인증 | Public |

### 고객 관리 (Customers)
| 경로 | 메서드 | 설명 | 권한 |
|------|--------|------|------|
| `/api/customers` | GET | 고객 목록 조회 | ALL |
| `/api/customers` | POST | 고객 생성 | ALL |
| `/api/customers/export` | GET | CSV 내보내기 | ALL |
| `/api/customers/[id]` | GET | 고객 상세 조회 | ALL |
| `/api/customers/[id]` | PATCH | 고객 정보 수정 | ALL |
| `/api/customers/[id]` | DELETE | 고객 삭제 | ADMIN |
| `/api/customers/[id]/logs` | GET | 상담이력 조회 | ALL |
| `/api/customers/[id]/logs` | POST | 상담이력 추가 | ALL |

### 상담사 관리 (Consultants)
| 경로 | 메서드 | 설명 | 권한 |
|------|--------|------|------|
| `/api/consultants` | GET | 상담사 목록 | ADMIN |
| `/api/consultants` | POST | 상담사 생성 | ADMIN |
| `/api/consultants/[id]` | PATCH | 정보 수정 | ADMIN |
| `/api/consultants/[id]` | DELETE | 상담사 삭제 | ADMIN |
| `/api/consultants/[id]/customers` | GET | 담당 고객 목록 | ALL |

### 정산 (Settlements)
| 경로 | 메서드 | 설명 | 권한 |
|------|--------|------|------|
| `/api/settlements` | GET | 정산 목록 | ADMIN |
| `/api/settlements/mine` | GET | 내 정산 목록 | CONSULTANT |
| `/api/settlements/[id]/confirm` | POST | 정산 확정 | ADMIN |

### 웹훅 (Webhooks)
| 경로 | 메서드 | 설명 | 권한 |
|------|--------|------|------|
| `/api/webhooks/stripe` | POST | Stripe 이벤트 | Signature |
| `/api/webhooks/linkcell` | POST | Linkcell 이벤트 | HMAC |

### 기타
| 경로 | 메서드 | 설명 | 권한 |
|------|--------|------|------|
| `/api/audit` | GET | 감사로그 조회 | ADMIN |
| `/api/referral` | GET | 레퍼럴 현황 | ALL |
| `/api/health` | GET | 헬스체크 | Public |

## 🚀 배포 가이드

### 환경변수 설정
```env
# 필수 환경변수
DATABASE_URL=postgresql://user:pass@host:5432/db
NEXTAUTH_SECRET=<32바이트 시크릿>
NEXTAUTH_URL=https://your-domain.com

# 초기 관리자
ADMIN_SEED_EMAIL=admin@google.com
ADMIN_SEED_PASSWORD=Admin1234!

# 웹훅
LINKCELL_WEBHOOK_SECRET=<HMAC 시크릿>
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### Docker 배포
```bash
# 프로덕션 빌드
docker compose -f docker-compose.prod.yml up -d

# HTTPS with Let's Encrypt
chmod +x scripts/init-letsencrypt.sh
./scripts/init-letsencrypt.sh
docker compose -f docker-compose.prod.ssl.yml up -d
```

## 📚 참고 문서

- [README.md](./README.md) - 프로젝트 개요
- [HANDOFF.md](./HANDOFF.md) - 작업 인수인계
- [DB_SCHEMA.md](./DB_SCHEMA.md) - 데이터베이스 스키마
- [ARCHITECTURE.md](./ARCHITECTURE.md) - 시스템 아키텍처
- [CHANGELOG.md](./CHANGELOG.md) - 버전 변경 이력

---

> **마지막 업데이트**: 2026-04-01
> **버전**: v2.8.0 (보안 강화 + 성능 최적화 + CRUD 관통 테스트)
> **담당**: Claude AI Assistant

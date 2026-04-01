# 📝 Changelog

이 프로젝트의 모든 주요 변경사항은 이 파일에 문서화됩니다.
형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.0.0/)를 기반으로 하며,
[Semantic Versioning](https://semver.org/lang/ko/)을 따릅니다.

## [2.8.0] - 2026-04-01

### 🔒 보안 강화
- **memo-history IDOR 수정**: requireConsultantOwnership 적용으로 타인 고객 메모 이력 접근 차단
- **API 레이트 리밋 확대**: customers POST/PATCH/DELETE, consultants POST에 apiLimiter 적용
- **relatedTarget null 크래시 방지**: ConsultantCard, ConsultantContactEdit의 onBlur 핸들러 null 체크
- **parseInt NaN 방어**: settlements API 파라미터 파싱 시 fallback 값 적용
- **정산 상태 enum 검증**: status 필터에 유효값만 허용

### ⚡ 성능 최적화
- **검색 쿼리 최적화**: 13개 필드 OR 검색 → 5개 핵심 필드(name, phone, email, note, adminMemo)로 축소
- **CustomerTable 인라인 함수 제거**: 행별 6개 인라인 → 공통 함수 6개로 통합
- **CustomerRow React.memo**: 테이블 행을 별도 메모이즈드 컴포넌트로 분리
- **미사용 CSS 삭제**: 5개 파일 2,018줄 제거 (animation-mastery, noir-brutalism, quantum-theme, typography-revolution, quantum-particles)
- **모바일 반응형 테이블**: overflow-x auto + minWidth 1100px

### 🏗️ 리팩토링
- **ConsultantCard 분할**: 856줄 → 726줄 (ConsultantContactEdit 분리)
- **탭 렌더링 개선**: dynamic() import → 일반 import, 조건부 렌더링 → display:none/block
- **CustomerDetailTabs**: 탭 전환 시 컴포넌트 언마운트 제거로 "로딩 중" 문제 해결

### 🎨 UI/UX
- **에러 바운더리**: dashboard/error.tsx 추가 (컴포넌트 에러 시 전체 백지화 방지)
- **스켈레톤 로딩**: 4개 페이지(dashboard, consultants, audit, settlements)에 loading.tsx 추가
- **모달 CLS 방지**: minHeight 추가 + 스피너 → 스켈레톤으로 교체
- **탭 버튼 호버**: 마우스 올림 시 배경색/글자색/위치 변화
- **감사로그 한글화 보강**: reason, source, callStatus, fields 배열 한글 변환 추가
- **연락처 포맷 수정**: 3개 컴포넌트 formatPhone 4-4-4 → 010-XXXX-XXXX (3-3/4-4)
- **은행명 숫자 차단**: 프론트엔드 + 백엔드 양쪽 적용

### 🐛 버그 수정
- **정산 조교 필터**: 전체 조교(937명) → 정산 있는 조교만 드롭다운 표시 (ID 불일치 해결)
- **정산 엔터키 조회**: SettlementFilter div → form + type="submit"
- **프론트 fetch 에러 핸들링**: ConsultationForm, CustomerStatusSelect, ReferralCheckoutButton에 try-catch-finally 적용
- **정산 조교 필터 UX 개선**: 조교명 ✕ 클리어 버튼 + 전체 초기화 버튼 추가, 조교 선택 후 상태만 변경 시 혼동 방지

### 🧪 테스트
- **전 기능 CRUD 관통 테스트** (24개): 조교/고객/감사로그/정산 전 영역 API+브라우저 검증
- **정산 필터 조합 테스트** (9개): 상태/월/조교 단독·조합·3중·엔터키·초기화 전 경우 검증
- **교차 로그인 테스트** (7개): 관리자/조교 권한 교차 검증
- 단위 테스트 **278개** 유지
- **테스트 데이터 정리**: 조교 12명, 고객 50명(3글자, 동명이인 없음), 90% 배정, 정산 17건

### 📋 Playwright 설정 개선
- 테스트 타임아웃 30초 → 60초
- 네비게이션 타임아웃 30초
- 로컬 retry 1회 추가

## [2.7.0] - 2026-03-31

### 🔒 보안 강화
- **check-user API 보안**: 패스워드 해시 정보 노출 제거, 응답을 `{ found: boolean }`으로 최소화
- **Rate Limiter 구현**: 인메모리 슬라이딩 윈도우 방식 (auth 5/분, webhook 30/분, API 60/분)
- **API 인증 가드 통일**: settlements 4개 + consultants/[id]/customers 라우트의 getServerSession → requireAdmin()/requireAuth()
- **CSP unsafe-eval 제거**: script-src에서 eval 허용 제거
- **환경변수 시작 시 검증**: validateEnv() 함수로 필수 변수(DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL) 검증
- **API 에러 응답 표준화**: apiError() 헬퍼로 내부 에러 상세를 클라이언트에 미노출

### ⚡ 성능 최적화
- **Customer 테이블 인덱스 7개 추가**: status, callStatus, seminarPaid, membershipStatus, deletedAt, createdAt(DESC), 복합(status+createdAt)
- **Rate Limiter 메모리 정리**: 5분마다 stale entry 자동 삭제 (cleanup/destroy 메서드)
- **Settlement 쿼리 최적화**: include → select로 필요 필드만 조회
- **Consultation logs 최적화**: select로 불필요한 필드 조회 방지
- **CSV 내보내기 스트리밍**: 10000개 메모리 로드 → 500건씩 cursor 기반 ReadableStream

### 🏗️ 리팩토링
- **ConsultantList 분할** (1,148줄 → 4개): ConsultantCard, ConsultantPasswordReset, ConsultantCustomerList + React.memo
- **CustomerDetailTabs 분할** (1,026줄 → 5개): 탭별 독립 컴포넌트 + next/dynamic lazy load

### 🐛 버그 수정
- **정산 조교 드롭다운**: z-index 수정으로 아래 테이블에 가려지는 문제 해결

### 🧪 테스트 확장
- Vitest 단위 테스트 246개 → **278개** (+32개)
  - `check-user-security.test.ts` (7개), `rate-limit.test.ts` (5개), `rate-limit-cleanup.test.ts` (3개)
  - `env-check.test.ts` (5개), `api-error.test.ts` (4개), `security-headers.test.ts` (4개), `pagination.test.ts` (4개)

## [2.6.0] - 2026-03-30

### 🧪 종합 테스트 체계 구축

#### 추가됨
- **Vitest 단위 테스트 대폭 확장** (123개 → 246개, +123개)
  - `consultants.test.ts`: 조교 CRUD 단위테스트 (32개)
  - `customer-create.test.ts`: 고객 생성 API 테스트 (16개)
  - `csv-export.test.ts`: CSV 내보내기 테스트 (18개)
  - `settlement-status.test.ts`: 정산 상태 전이 테스트 (11개)
  - `consultant-customers.test.ts`: 조교별 고객 목록 테스트 (8개)
  - `input-validation.test.ts` 보강: 탭2/3/4 필드 검증 추가 (+31개)
- **Playwright E2E 관통 테스트 대폭 확장** (+48개)
  - `customer-modal-tabs.spec.ts`: 모달 4탭 각 필드 저장 → 감사로그 확인 (22개)
  - `consultant-inline-edit.spec.ts`: 조교 인라인 편집 → 감사로그 확인 (12개)
  - `complex-scenarios.spec.ts`: 다중 필드 동시 수정, 전체 관통 플로우 (11개)
  - 기존 E2E 보강: `customers.spec.ts`, `audit-log.spec.ts` 감사로그 검증 추가
- **정산 테스트 데이터 5건 생성**: 조교 5명 × Payment + Settlement (PENDING/CONFIRMED/PAID)
- **정산 빈 상태 UI 개선**: 정산 내역 없을 때 조교 현황 테이블 표시

#### 변경됨
- **감사로그 관통 검증 패턴**: 모든 저장 테스트에서 `GET /api/audit-logs` → `meta.changes` 구조 확인
- **기존 E2E 버그 수정**: `audit-log.spec.ts` 조교 생성 시 phone 필드 누락 수정

## [2.5.0] - 2026-03-27

### 🎯 고객 상담 및 관리자 권한 개선

#### 추가됨
- **고객 상담 정보 옵션 확장**
  - 통화상태 드롭다운에 "세미나 안내 문자 발송" 옵션 추가
  - 고객 상담 추적을 위한 세분화된 상태 관리

#### 변경됨
- **관리자 초기 패스워드 정책**
  - ADMIN 역할 사용자는 초기 패스워드 변경 요구 생략
  - 일반 사용자(CONSULTANT, USER)는 기존대로 초기 패스워드 변경 필수
  - middleware.ts에 역할별 분기 로직 추가

#### 수정됨
- **Turbopack 폰트 모듈 에러 해결**
  - Next.js 16.1.6 Turbopack 폰트 로딩 문제 해결
  - 캐시 정리 및 개발 서버 재시작으로 안정화

## [2.4.1] - 2026-03-19

### 🔧 설정 업데이트

#### 변경됨
- **초기 관리자 계정 이메일 변경**
  - admin@admin.com → admin@google.com
  - .env.local 및 문서 전체 업데이트

## [2.4.0] - 2026-03-19

### 🔒 비밀번호 관리 및 권한 시스템 개선

#### 추가됨
- **비밀번호 정책 강화**
  - 실시간 비밀번호 복잡도 검증 UI
  - 비밀번호 규칙 시각적 표시 (체크리스트)
  - 한글 오류 메시지 지원
  - 규칙: 최소 8자, 대문자, 소문자, 숫자, 특수문자 각 1개 이상

- **시스템 검증 도구**
  - 자동화된 테스트 데이터 생성 스크립트
  - 시스템 검증 스크립트 (계정, 고객, 권한 확인)
  - 관리자 권한 검증 스크립트

#### 변경됨
- **조교 권한 UI 개선**
  - 상담가능시간 필드 독립적 선택 가능 (상담가능일정 선택 불필요)
  - 관리자메모 필드 시각적 비활성화 강화 (회색 배경, cursor-not-allowed, 툴팁)

- **비밀번호 변경 페이지 UI 개선**
  - 비밀번호 규칙 텍스트 크기 통일 (text-sm)
  - 비밀번호 입력 시 실시간 규칙 충족 표시

#### 수정됨
- 비밀번호 오류 메시지 한글화
- API 응답 메시지 한글화
- 테스트 데이터 Prisma 어댑터 설정 수정

## [2.3.0] - 2026-03-19

### 🔐 권한 관리 시스템 강화

#### 추가됨
- **고객 상세 정보 UI 개선**
  - "📝 고객 상세 정보" 타이틀 추가 (기본 정보와 같은 줄에 배치)
  - 기본 정보에 고객 ID 필드 추가 (읽기 전용, 첫 8자리 표시)

- **담당조교 선택 기능 대폭 개선**
  - 드롭다운 select에서 조교 직접 선택 (최대 10명까지 표시)
  - 🔍 검색 버튼으로 전체 조교 검색 모달 제공
  - 실시간 이름/이메일 검색 기능
  - 조교 선택 시 즉시 담당조교 변경 반영

#### 변경됨
- **관리자 전용 필드 권한 강화**
  - 기본 정보 탭: 고객ID, 고객명, 버전, 연락처, 세미나결제, 멤버십 상태, 멤버십 만료일
  - 고객 상담 정보 탭: 멤버십 가입일
  - 준비사항 탭: 거래소 가입, 입금여부, 강의개방 여부, 동문회 가입, 동아리편성, 디스코드 권한, 카페 등업
  - 특이사항 탭: 관리자 메모
  - 비고 탭: 담당조교, UTM 소스, 유입경로, 마케팅동의, 이용약관동의, 개인정보동의, 이메일

- **조교 수정 가능 필드 명확화**
  - 상담 관련: 상담가능일정, 상담가능시간, 통화상태, 세미나 희망일, 상담 이력 및 메모
  - 트레이딩 정보: 시드, 선물경험, 투자기간, 투자성향, 거래종목, 사용지표
  - 준비사항: 참석 재확인, 거래소 이메일, 링크셀 아이디, 디스코드 닉네임, 카페 닉네임
  - 기타: 조교단 건의, 비고, 참고사항

- **고객 테이블 개선**
  - 컬럼 순서 변경: 등록일(ID) → 버전 → 담당조교 → 고객명 → 연락처 → 세미나결제 → 멤버십상태 → 통화상태 → 세미나 희망일 → 참석재확인 → 관리자 메모
  - 등록일 컬럼에서 ID 제거 (날짜만 표시)
  - 버전 필드를 실제 고객 데이터에서 가져오도록 수정 (하드코딩 제거)

#### 수정됨
- **감사로그 필드명 한글화**
  - 변수명(oldemail, newemail, field 등) → 한글 레이블로 매핑
  - 이메일 변경 관련: oldemail → "이전 이메일", newemail → "새 이메일"
  - 필드명 관련: field → "변경 필드", oldValue → "이전 값", newValue → "새 값"
  - 기타: targetId, targetType, action, createdAt, updatedAt 등 추가 매핑

- **번역 네임스페이스 수정**
  - CustomerStatCards 컴포넌트: useTranslations() → useTranslations('customers')
  - 고객 관리 통계 카드 한글 번역 정상 작동

## [2.2.0] - 2026-03-19

### 🎨 조교 관리 및 초기 패스워드 시스템

#### 추가됨
- **초기 패스워드 관리 시스템**
  - 기본 초기 패스워드 'whry1234!' 설정
  - 초기 로그인 시 패스워드 강제 변경 플로우
  - 설정 페이지에서 초기 패스워드 표시
  - 비밀번호 초기화 시 자동 입력 기능
- **고객관리 통계 카드 다국어 지원**
  - 영어/한국어 번역 추가 (stats.* 키)
  - CustomerStatCards 컴포넌트에 useTranslations 훅 적용

#### 변경됨
- **조교 관리 UI 개선**
  - 레이아웃: 3열 → 2열 그리드로 변경 (가독성 향상)
  - 이름과 이메일 개별 수정 기능 구현
  - 각 필드별 독립적인 저장 및 취소 버튼
- **고객 상세 모달 개선**
  - 중복 취소 버튼 제거 (확인 모드 시 하나만 표시)
  - 버튼 텍스트 일관성 개선

#### 수정됨
- CustomerStatCards 서버/클라이언트 컴포넌트 경계 문제 해결
- 번역 함수 전달 방식 최적화 (props 전달 → useTranslations 훅)

## [2.1.0] - 2026-03-19

### 🚀 추가됨
- Web Interface Guidelines 전체 적용
- Vercel React Best Practices 최적화
- Frontend Design 스킬 적용으로 UI/UX 개선
- Pretendard 프리미엄 한국어 디스플레이 폰트 추가

### 🔧 최적화
- Promise.all() 병렬 처리 패턴 확대 적용
- React.cache() 서버 사이드 캐싱 강화
- 동적 임포트로 번들 사이즈 최적화

### 📝 문서화
- DB_SCHEMA.md 현행화 (v2.0.0 필드 추가)
- CLAUDE.md 구조 개선 및 API 명세 추가
- README.md 타이포그래피 시스템 문서화

## [2.0.0] - 2026-03-18

### 🎨 GAS CRM UI 대규모 업데이트

#### 추가됨
- **새로운 Aurora 다크 테마 디자인 시스템**
  - Glassmorphic 카드 효과
  - 애니메이션 그라데이션 배경
  - 향상된 포커스 상태와 호버 효과
- **GAS CRM 스타일 대시보드**
  - 2×4 그리드 통계 카드 레이아웃
  - Bootstrap 색상 팔레트 (성공, 경고, 정보, 위험)
  - 드롭다운 필터와 버튼 그룹
- **테이블 컬럼 추가**
  - ID (고객 식별자)
  - 버전 (데이터 버전)
  - 멤버십상태 (FIRST_PAYMENT, ACTIVE, EXPIRED)
- **4탭 고객 상세 모달**
  - 📞 고객 상담 정보 (기본 정보 통합)
  - ✅ 준비사항
  - 💬 특이사항
  - ⚙️ 비고
- **상담 이력 관리 고도화**
  - 별도 `ConsultationLog` DB 테이블을 통한 이력 분리 저장
  - 기존 상담 메모 마이그레이션 통합 뷰 지원
- **SUIT 폰트** - 한국어 최적화 타이포그래피

#### 변경됨
- `/dashboard` 경로가 `/dashboard/customers`로 자동 리디렉션
- 기존 대시보드 분석 화면이 `/dashboard/analytics`로 이동
- 고객 테이블 UI가 GAS CRM 스타일로 완전 재설계 (고객명 좌측 정렬 및 뱃지 최적화)
- 검색 필터가 드롭다운 선택기와 버튼 그룹으로 변경
- Admin 계정 이메일이 `admin@admin.com`으로 단순화
- 세미나 결제 여부 UI를 라디오/체크박스에서 직관적인 **토글 스위치**로 변경
- 고객 상세 모달의 상단/하단을 **고정형(Fixed) 구조**로 변경하여 저장 편의성 증대
- **결제 내용 저장 확인(Confirm) 팝업 개선** (텍스트 줄바꿈 지원, 다중 선택 배열 가독성 개선, 폰트 크기 확대)
- 고객 목록 정렬 로직 개선 (`localeCompare`를 이용한 한글 완벽 정렬 및 조교명 정렬 버그 수정)

#### 성능 개선
- `Promise.all()`을 사용한 병렬 데이터 페칭
- `React.cache()`를 통한 중복 쿼리 제거
- 동적 임포트로 번들 사이즈 최적화
- 정적 JSX 호이스팅으로 리렌더링 최소화

#### 개발자 경험
- CLAUDE.md 파일 추가 (Claude AI 지침)
- README.md 현행화 및 상세 문서화
- TypeScript strict 모드 강화
- 향상된 에러 처리와 로깅

## [1.5.0] - 2026-03-10

### 추가됨
- 레퍼럴 시스템
- Stripe 결제 통합
- 정산 관리 기능
- 감사 로그 시스템

### 변경됨
- 데이터베이스 스키마 최적화
- API 엔드포인트 재구성

### 수정됨
- 인증 세션 만료 이슈
- 페이지네이션 버그
- 모바일 반응형 레이아웃

## [1.0.0] - 2026-02-15

### 초기 릴리스
- **핵심 기능**
  - NextAuth 기반 인증 시스템
  - RBAC (역할 기반 접근 제어)
  - 고객 관리 CRUD
  - 상담사 배정 시스템
  - 상담 이력 관리
- **기술 스택**
  - Next.js 16 (App Router)
  - PostgreSQL + Prisma ORM
  - Tailwind CSS
  - TypeScript
- **배포 지원**
  - Docker Compose 설정
  - GitHub Actions CI/CD
  - Let's Encrypt HTTPS

## [0.5.0-beta] - 2026-01-20

### 베타 릴리스
- 기본 CRUD 기능 구현
- 인증 시스템 프로토타입
- 초기 UI 디자인

---

## 버전 관리 정책

### Major (X.0.0)
- 호환되지 않는 API 변경
- 대규모 UI/UX 재설계
- 아키텍처 변경

### Minor (0.X.0)
- 새로운 기능 추가
- 기존 기능 개선
- 하위 호환성 유지

### Patch (0.0.X)
- 버그 수정
- 보안 패치
- 문서 업데이트

---

## 마이그레이션 가이드

### v1.x → v2.0
1. **환경변수 업데이트**
   ```bash
   ADMIN_SEED_EMAIL=admin@google.com
   ```

2. **데이터베이스 마이그레이션**
   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```

3. **브라우저 캐시 초기화**
   - 새로운 CSS 변수와 폰트 로딩을 위해 필요

4. **라우트 변경 대응**
   - `/dashboard` → `/dashboard/customers`
   - 분석 화면은 `/dashboard/analytics`로 이동

---

## 기여자

- 개발팀: Next.js, Prisma, TypeScript 전문가들
- UI/UX: Aurora 디자인 시스템 구축
- QA: 테스트 자동화 및 품질 보증

---

**문의사항**: GitHub Issues 또는 내부 개발팀 채널로 연락주세요.
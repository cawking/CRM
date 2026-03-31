# 성능 최적화 설계서

> **작성일**: 2026-03-31
> **범위**: CRM 시스템 전체 성능 개선 (DB, API, 프론트엔드)
> **접근 방식**: 영향도 순차 수정 (Critical → High → Medium → Low)

---

## 1. Critical — Customer 테이블 인덱스 추가

### 문제
Customer 테이블에 인덱스가 없어 status, callStatus, seminarPaid 등 필터 시 풀테이블 스캔 발생.

### 수정
- `prisma/schema.prisma`의 Customer 모델에 인덱스 추가:
  - `@@index([status])` — 상태 필터
  - `@@index([callStatus])` — 통화 상태 필터
  - `@@index([seminarPaid])` — 세미나 결제 필터
  - `@@index([membershipStatus])` — 멤버십 필터
  - `@@index([createdAt(sort: Desc)])` — 정렬 최적화
  - `@@index([status, createdAt(sort: Desc)])` — 복합 인덱스
  - `@@index([deletedAt])` — soft delete 필터
- `npx prisma migrate dev` 실행

### 테스트
- 마이그레이션 성공 확인
- 기존 테스트 전체 통과 확인

### 대상 파일
- `prisma/schema.prisma`

---

## 2. Critical — 고객 목록 페이징 도입

### 문제
`customers/page.tsx`에서 `limit: 10000`으로 전체 고객을 한 번에 로드. 초기 로드 시간 5-8초, 메모리 100MB+.

### 수정
- `limit: 10000` → `limit: 50` (기본 페이지 크기)
- URL searchParams에서 `page` 파라미터 추출, `skip` 계산
- 이미 `total` count를 조회하고 있으므로 페이징 UI에 활용
- `CustomerTable` 하단에 페이지네이션 UI 추가 (이전/다음 + 페이지 번호)
- 필터/검색 변경 시 page를 1로 리셋

### 테스트
- 페이징 파라미터에 따른 skip/take 계산 확인
- 필터 변경 시 page 리셋 확인
- 기존 테스트 통과 확인

### 대상 파일
- `src/app/dashboard/customers/page.tsx`
- `src/components/CustomerTable.tsx` (페이지네이션 UI 추가)
- `src/components/Pagination.tsx` (신규 — 공통 페이지네이션 컴포넌트)

---

## 3. High — Rate Limiter stale entry 메모리 정리

### 문제
한 번 접근 후 다시 오지 않는 IP의 entry가 Map에 영원히 남아 메모리 누수.

### 수정
- `RateLimiter` 클래스에 `cleanup()` 메서드 추가 — 빈 timestamps entry 삭제
- 생성자에서 5분 간격 `setInterval`로 자동 정리
- `destroy()` 메서드로 interval 해제 (테스트 정리용)

### 테스트
- stale entry가 cleanup 후 삭제되는지 확인
- cleanup 간격 동작 확인
- 기존 rate-limit 테스트 통과

### 대상 파일
- `src/lib/rate-limit.ts`
- `src/__tests__/rate-limit.test.ts` (보강)

---

## 4. High — 검색 Full-Text Search 완성

### 문제
12개 필드 OR + `contains` + `insensitive` → 풀테이블 스캔. 고객 수 증가 시 검색 응답 수 초.

### 수정
- PostgreSQL `search_vector` tsvector 컬럼 + GIN 인덱스 추가 (raw SQL migration)
- 트리거로 insert/update 시 자동 갱신 (name, phone, email, consultMemo, discordNickname 등)
- `simple` 딕셔너리 사용 (한국어 형태소 분석 불필요)
- API 검색 쿼리를 `$queryRaw` + `to_tsquery`로 교체
- tsvector 미지원 시 기존 OR 조건을 fallback으로 유지

### 테스트
- Full-Text Search 쿼리 동작 확인
- fallback 동작 확인
- 기존 검색 테스트 통과

### 대상 파일
- `prisma/migrations/` (신규 raw SQL migration)
- `src/app/dashboard/customers/page.tsx` (검색 쿼리 변경)
- `src/app/api/customers/route.ts` (API 검색 쿼리 변경)

---

## 5. Medium — Settlement 쿼리 관계 깊이 최적화

### 문제
`settlement → payment → customer` 3레벨 include로 불필요한 데이터 로드.

### 수정
- `include` → `select`로 변경, 필요 필드만 명시적 선택
- 3레벨 중첩을 최소화

### 테스트
- 기존 정산 테스트 통과
- 응답 필드 확인

### 대상 파일
- `src/app/dashboard/settlements/page.tsx`

---

## 6. Medium — Consultation logs select 최적화

### 문제
`consultationLog.findMany`에서 모든 필드를 가져옴. TEXT 타입 불필요 필드 포함.

### 수정
- `select`로 필요 필드만 조회 (id, content, source, logType, createdAt, author)

### 테스트
- 기존 consultation-logs 테스트 통과

### 대상 파일
- `src/app/api/customers/[id]/logs/route.ts`

---

## 7. Medium — ConsultantList 컴포넌트 분할

### 문제
1,148줄의 단일 컴포넌트. 번들 크기와 리렌더링에 부정적.

### 수정
- `ConsultantCard.tsx` 추출 — 개별 조교 카드 (편집 상태 관리)
- `ConsultantPasswordReset.tsx` 추출 — 비밀번호 변경 로직
- `ConsultantCustomerList.tsx` 추출 — 담당 고객 목록
- 각 하위 컴포넌트에 `React.memo` 적용
- `ConsultantList.tsx`는 목록 레이아웃 + 상태 관리만 담당

### 테스트
- 기존 E2E 조교 테스트 통과 확인

### 대상 파일
- `src/components/ConsultantList.tsx` (분할)
- `src/components/ConsultantCard.tsx` (신규)
- `src/components/ConsultantPasswordReset.tsx` (신규)
- `src/components/ConsultantCustomerList.tsx` (신규)

---

## 8. Medium — CustomerDetailTabs 동적 로드 분할

### 문제
1,026줄의 단일 컴포넌트. 모달 열 때 전체 탭이 한 번에 로드.

### 수정
- 각 탭을 독립 컴포넌트로 분할 (`ConsultationTab`, `PreparationTab`, `NotesTab`, `SettingsTab`)
- `next/dynamic`으로 비활성 탭은 lazy load
- 활성 탭만 렌더링

### 테스트
- 기존 E2E 모달 4탭 테스트 통과 확인

### 대상 파일
- `src/components/CustomerDetailTabs.tsx` (분할)
- `src/components/tabs/ConsultationTab.tsx` (신규)
- `src/components/tabs/PreparationTab.tsx` (신규)
- `src/components/tabs/NotesTab.tsx` (신규)
- `src/components/tabs/SettingsTab.tsx` (신규)

---

## 9. Low — CSV 내보내기 스트리밍 처리

### 문제
10,000개 레코드를 메모리에 로드 후 CSV 생성. 대량 데이터 시 OOM 위험.

### 수정
- Prisma cursor 기반 페이징으로 배치 처리 (500건씩)
- `ReadableStream`으로 스트리밍 응답 반환
- 메모리 사용량을 일정하게 유지

### 테스트
- CSV 내보내기 기존 테스트 통과
- 스트리밍 응답 확인

### 대상 파일
- `src/app/api/customers/export/route.ts`

---

## 검증 전략

- 각 수정 시 해당 테스트 추가/보강
- 수정 완료 후 전체 테스트 스위트 실행 (`npx vitest run`)
- 기존 271개 단위 테스트가 깨지지 않는지 확인
- DB 마이그레이션은 개발 환경에서 검증

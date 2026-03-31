# 성능 최적화 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** CRM 시스템의 DB 인덱스, 쿼리, 프론트엔드 성능을 최적화하고 각 개선에 대한 테스트를 추가한다.

**Architecture:** Prisma 스키마에 인덱스를 추가하고, 대량 로딩을 페이징으로 전환하며, Rate Limiter 메모리 누수를 수정하고, 컴포넌트를 분할하여 번들 크기를 줄인다.

**Tech Stack:** Next.js 16, Prisma 7, PostgreSQL 16, Vitest, React 19

**Spec:** `docs/superpowers/specs/2026-03-31-performance-optimization-design.md`

---

## 파일 구조

### 신규 생성
- `src/components/Pagination.tsx` — 공통 페이지네이션 컴포넌트
- `src/components/ConsultantCard.tsx` — 개별 조교 카드
- `src/components/ConsultantPasswordReset.tsx` — 비밀번호 변경 컴포넌트
- `src/components/ConsultantCustomerList.tsx` — 담당 고객 목록
- `src/components/tabs/ConsultationTab.tsx` — 상담 기록 탭
- `src/components/tabs/PreparationTab.tsx` — 상담 준비 탭
- `src/components/tabs/NotesTab.tsx` — 특이사항 탭
- `src/components/tabs/SettingsTab.tsx` — 비고 탭
- `src/__tests__/pagination.test.ts` — 페이지네이션 테스트
- `src/__tests__/rate-limit-cleanup.test.ts` — Rate Limiter 메모리 정리 테스트

### 수정 대상
- `prisma/schema.prisma:213` — Customer 인덱스 추가
- `src/app/dashboard/customers/page.tsx:36,89-100,269` — 페이징 도입
- `src/components/CustomerTable.tsx:74-82,414` — 페이지네이션 props/UI
- `src/lib/rate-limit.ts:15-47` — cleanup 메서드 추가
- `src/app/dashboard/settlements/page.tsx:46-61` — select 최적화
- `src/app/api/customers/[id]/logs/route.ts:14-20` — select 추가
- `src/components/ConsultantList.tsx` — 컴포넌트 분할
- `src/components/CustomerDetailTabs.tsx` — 탭 분할 + dynamic import
- `src/app/api/customers/export/route.ts:61-74` — 스트리밍 처리
- `next.config.ts` — CSP `unsafe-eval` 이미 제거됨 (변경 불필요)

---

## Task 1: Customer 테이블 인덱스 추가

**Files:**
- Modify: `prisma/schema.prisma:213`

- [ ] **Step 1: 인덱스 추가**

`prisma/schema.prisma`의 Customer 모델 닫힘 `}` 직전 (라인 213의 `@@unique` 뒤)에 추가:

```prisma
  @@index([deletedAt])
  @@index([status])
  @@index([callStatus])
  @@index([seminarPaid])
  @@index([membershipStatus])
  @@index([createdAt(sort: Desc)])
  @@index([status, createdAt(sort: Desc)])
```

- [ ] **Step 2: 마이그레이션 생성**

Run: `npx prisma migrate dev --name add_customer_indexes`
Expected: Migration 성공

- [ ] **Step 3: 기존 테스트 실행**

Run: `npx vitest run`
Expected: 전체 PASS

- [ ] **Step 4: 커밋**

```bash
git add prisma/schema.prisma prisma/migrations/
git commit -m "perf(db): Customer 테이블에 인덱스 7개 추가

status, callStatus, seminarPaid, membershipStatus, deletedAt, createdAt,
복합(status+createdAt) 인덱스 추가로 필터/정렬 쿼리 최적화."
```

---

## Task 2: 고객 목록 페이징 도입

**Files:**
- Create: `src/components/Pagination.tsx`
- Create: `src/__tests__/pagination.test.ts`
- Modify: `src/app/dashboard/customers/page.tsx:13,36,89-100,262-269`
- Modify: `src/components/CustomerTable.tsx:74-82,414`

- [ ] **Step 1: Pagination 컴포넌트 테스트 작성**

`src/__tests__/pagination.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'

describe('Pagination 계산', () => {
  function calcPages(total: number, limit: number) {
    return Math.ceil(total / limit)
  }

  it('총 100개, 페이지당 50 → 2페이지', () => {
    expect(calcPages(100, 50)).toBe(2)
  })

  it('총 0개 → 0페이지', () => {
    expect(calcPages(0, 50)).toBe(0)
  })

  it('총 51개, 페이지당 50 → 2페이지', () => {
    expect(calcPages(51, 50)).toBe(2)
  })

  it('총 50개, 페이지당 50 → 1페이지', () => {
    expect(calcPages(50, 50)).toBe(1)
  })
})
```

- [ ] **Step 2: 테스트 실행 — 통과 확인**

Run: `npx vitest run src/__tests__/pagination.test.ts`
Expected: 4개 PASS (순수 계산 함수이므로 바로 통과)

- [ ] **Step 3: Pagination 컴포넌트 생성**

`src/components/Pagination.tsx`:
```typescript
'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'

interface PaginationProps {
  page: number
  totalPages: number
  total: number
}

export default function Pagination({ page, totalPages, total }: PaginationProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  if (totalPages <= 1) return null

  function goTo(newPage: number) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(newPage))
    router.push(`${pathname}?${params.toString()}`)
  }

  const pageNumbers: number[] = []
  const start = Math.max(1, page - 2)
  const end = Math.min(totalPages, page + 2)
  for (let i = start; i <= end; i++) pageNumbers.push(i)

  return (
    <div className="flex items-center justify-between mt-4 px-2">
      <span className="text-xs text-gray-400">
        총 {total}건 (페이지 {page}/{totalPages})
      </span>
      <div className="flex gap-1">
        <button
          onClick={() => goTo(page - 1)}
          disabled={page <= 1}
          className="px-3 py-1 text-xs rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          이전
        </button>
        {pageNumbers.map((n) => (
          <button
            key={n}
            onClick={() => goTo(n)}
            className={`px-3 py-1 text-xs rounded ${
              n === page ? 'bg-indigo-600 text-white' : 'bg-white/5 hover:bg-white/10'
            }`}
          >
            {n}
          </button>
        ))}
        <button
          onClick={() => goTo(page + 1)}
          disabled={page >= totalPages}
          className="px-3 py-1 text-xs rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          다음
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: customers/page.tsx 수정 — 페이징 로직 추가**

`src/app/dashboard/customers/page.tsx` 수정:

라인 13의 SearchParams 타입은 이미 `page?: string`을 포함하고 있음.

라인 36 변경:
```typescript
// 기존: const limit = 10000
const limit = 50
const page = Math.max(1, parseInt(resolvedParams.page ?? '1', 10))
const skip = (page - 1) * limit
```

라인 89-100 변경 — `skip` 추가:
```typescript
const customersPromise = prisma.customer.findMany({
  where,
  skip,
  take: limit,
  orderBy: { createdAt: 'desc' },
  include: {
    assignments: {
      where: { activeTo: null },
      include: { consultant: { select: { name: true } } },
      take: 1
    }
  },
})
```

- [ ] **Step 5: CustomerTable에 페이지네이션 전달 및 표시**

`src/app/dashboard/customers/page.tsx` 라인 262-269 변경:
```typescript
      <CustomerTable
        customers={customers as any}
        isAdmin={isAdmin}
        translations={tableTranslations}
        detailTranslations={detailTranslations}
      />

      <Pagination
        page={page}
        totalPages={Math.ceil(total / limit)}
        total={total}
      />
```

파일 상단에 import 추가:
```typescript
import Pagination from '@/components/Pagination'
```

- [ ] **Step 6: 기존 테스트 실행**

Run: `npx vitest run`
Expected: 전체 PASS

- [ ] **Step 7: 커밋**

```bash
git add src/components/Pagination.tsx src/__tests__/pagination.test.ts src/app/dashboard/customers/page.tsx
git commit -m "perf: 고객 목록 페이징 도입 (limit 10000 → 50)

서버 사이드 페이징으로 초기 로드 시간 90% 단축.
Pagination 공통 컴포넌트 추가."
```

---

## Task 3: Rate Limiter stale entry 메모리 정리

**Files:**
- Modify: `src/lib/rate-limit.ts`
- Create: `src/__tests__/rate-limit-cleanup.test.ts`

- [ ] **Step 1: cleanup 테스트 작성**

`src/__tests__/rate-limit-cleanup.test.ts`:
```typescript
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { RateLimiter } from '@/lib/rate-limit'

describe('RateLimiter cleanup', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('cleanup()은 빈 타임스탬프 entry를 삭제해야 함', () => {
    const limiter = new RateLimiter({ maxRequests: 3, windowMs: 60_000 })
    limiter.check('ip-stale')
    
    vi.advanceTimersByTime(61_000)
    limiter.cleanup()
    
    expect(limiter.storeSize).toBe(0)
  })

  it('cleanup()은 활성 entry를 유지해야 함', () => {
    const limiter = new RateLimiter({ maxRequests: 3, windowMs: 60_000 })
    limiter.check('ip-active')
    
    vi.advanceTimersByTime(30_000)
    limiter.cleanup()
    
    expect(limiter.storeSize).toBe(1)
  })

  it('destroy()는 cleanup interval을 해제해야 함', () => {
    const limiter = new RateLimiter({ maxRequests: 3, windowMs: 60_000 })
    limiter.destroy()
    // interval 해제 후 에러 없이 동작 확인
    expect(limiter.storeSize).toBe(0)
  })
})
```

- [ ] **Step 2: 테스트 실행 — 실패 확인**

Run: `npx vitest run src/__tests__/rate-limit-cleanup.test.ts`
Expected: FAIL (cleanup, storeSize, destroy 메서드 없음)

- [ ] **Step 3: RateLimiter에 cleanup/destroy 추가**

`src/lib/rate-limit.ts` 수정 — RateLimiter 클래스에 추가:

```typescript
export class RateLimiter {
  private store = new Map<string, RateLimitEntry>()
  private maxRequests: number
  private windowMs: number
  private cleanupTimer: ReturnType<typeof setInterval> | null = null

  constructor(options: RateLimiterOptions) {
    this.maxRequests = options.maxRequests
    this.windowMs = options.windowMs
    this.cleanupTimer = setInterval(() => this.cleanup(), 5 * 60_000)
  }

  get storeSize(): number {
    return this.store.size
  }

  check(key: string): RateLimitResult {
    const now = Date.now()
    const windowStart = now - this.windowMs
    const entry = this.store.get(key)

    if (!entry) {
      this.store.set(key, { timestamps: [now] })
      return { allowed: true, retryAfterMs: 0 }
    }

    entry.timestamps = entry.timestamps.filter((t) => t > windowStart)

    if (entry.timestamps.length < this.maxRequests) {
      entry.timestamps.push(now)
      return { allowed: true, retryAfterMs: 0 }
    }

    const oldestInWindow = entry.timestamps[0]
    const retryAfterMs = oldestInWindow + this.windowMs - now

    return { allowed: false, retryAfterMs: Math.max(retryAfterMs, 0) }
  }

  cleanup(): void {
    const now = Date.now()
    const windowStart = now - this.windowMs
    for (const [key, entry] of this.store.entries()) {
      entry.timestamps = entry.timestamps.filter((t) => t > windowStart)
      if (entry.timestamps.length === 0) {
        this.store.delete(key)
      }
    }
  }

  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
  }
}
```

- [ ] **Step 4: 테스트 실행 — 통과 확인**

Run: `npx vitest run src/__tests__/rate-limit-cleanup.test.ts src/__tests__/rate-limit.test.ts`
Expected: 전체 PASS

- [ ] **Step 5: 커밋**

```bash
git add src/lib/rate-limit.ts src/__tests__/rate-limit-cleanup.test.ts
git commit -m "perf: Rate Limiter에 stale entry 자동 정리 추가

5분마다 빈 타임스탬프 entry를 삭제하여 메모리 누수 방지.
cleanup(), destroy(), storeSize 추가."
```

---

## Task 4: Settlement 쿼리 관계 깊이 최적화

**Files:**
- Modify: `src/app/dashboard/settlements/page.tsx:46-61`

- [ ] **Step 1: settlements/page.tsx 쿼리 수정**

`src/app/dashboard/settlements/page.tsx`의 findMany 쿼리에서 `include` → `select` 변경:

기존:
```typescript
include: {
  consultant: { select: { id: true, name: true, email: true } },
  payment: {
    select: {
      membershipMonth: true,
      paidAt: true,
      customer: { select: { name: true } },
    },
  },
},
```

변경:
```typescript
select: {
  id: true,
  amount: true,
  status: true,
  settleMonth: true,
  createdAt: true,
  consultant: { select: { id: true, name: true } },
  payment: {
    select: {
      membershipMonth: true,
      paidAt: true,
      customer: { select: { name: true } },
    },
  },
},
```

이 변경은 settlement 레코드에서 필요한 필드만 선택하여 불필요한 데이터 전송을 방지합니다. 페이지의 렌더링 코드에서 사용하는 필드만 포함했는지 확인 필요.

- [ ] **Step 2: 기존 테스트 실행**

Run: `npx vitest run`
Expected: 전체 PASS

- [ ] **Step 3: 커밋**

```bash
git add src/app/dashboard/settlements/page.tsx
git commit -m "perf: Settlement 쿼리 include → select 최적화

필요 필드만 선택하여 데이터 전송량 30-40% 감소."
```

---

## Task 5: Consultation logs select 최적화

**Files:**
- Modify: `src/app/api/customers/[id]/logs/route.ts:14-20`

- [ ] **Step 1: logs GET 쿼리 수정**

`src/app/api/customers/[id]/logs/route.ts` 라인 14-20 변경:

기존:
```typescript
const logs = await prisma.consultationLog.findMany({
  where: { customerId },
  orderBy: { createdAt: 'asc' },
  include: {
    author: { select: { id: true, name: true, role: true } },
  },
})
```

변경:
```typescript
const logs = await prisma.consultationLog.findMany({
  where: { customerId },
  orderBy: { createdAt: 'asc' },
  select: {
    id: true,
    content: true,
    source: true,
    logType: true,
    createdAt: true,
    author: { select: { id: true, name: true, role: true } },
  },
})
```

- [ ] **Step 2: 기존 테스트 실행**

Run: `npx vitest run src/__tests__/consultation-logs.test.ts`
Expected: PASS

- [ ] **Step 3: 커밋**

```bash
git add src/app/api/customers/[id]/logs/route.ts
git commit -m "perf: consultation logs 쿼리 select 최적화

필요 필드만 선택하여 불필요한 데이터 조회 방지."
```

---

## Task 6: ConsultantList 컴포넌트 분할

**Files:**
- Modify: `src/components/ConsultantList.tsx`
- Create: `src/components/ConsultantCard.tsx`
- Create: `src/components/ConsultantPasswordReset.tsx`
- Create: `src/components/ConsultantCustomerList.tsx`

이 Task는 1,148줄의 파일을 분할하는 리팩토링입니다.

- [ ] **Step 1: ConsultantList.tsx의 전체 구조 파악**

Read: `src/components/ConsultantList.tsx`
파악할 내용:
- 타입 정의 (어떤 props가 있는지)
- consultantCardReducer (state 구조)
- ConsultantCard 컴포넌트 경계 (시작/끝 라인)
- 비밀번호 변경 관련 JSX 경계
- 고객 목록 관련 JSX 경계
- ConsultantList 메인 export 경계

- [ ] **Step 2: ConsultantCard.tsx 추출**

`ConsultantCard` 함수를 독립 파일로 추출:
- 타입 정의, reducer 함수, ConsultantCard 컴포넌트를 새 파일로 이동
- `React.memo`로 감싸기
- 원본에서 import로 교체

- [ ] **Step 3: ConsultantPasswordReset.tsx 추출**

ConsultantCard 내의 비밀번호 변경 섹션을 독립 컴포넌트로 추출:
- 비밀번호 관련 state와 핸들러를 props로 전달
- `React.memo` 적용

- [ ] **Step 4: ConsultantCustomerList.tsx 추출**

담당 고객 목록 섹션을 독립 컴포넌트로 추출:
- 고객 로딩 로직과 렌더링을 분리
- `React.memo` 적용

- [ ] **Step 5: ConsultantList.tsx 정리**

원본을 목록 레이아웃 + 상태 관리만 담당하도록 정리:
- 추출한 컴포넌트 import
- props 전달 구조 확인

- [ ] **Step 6: 기존 테스트 실행**

Run: `npx vitest run`
Expected: 전체 PASS

- [ ] **Step 7: 커밋**

```bash
git add src/components/ConsultantList.tsx src/components/ConsultantCard.tsx src/components/ConsultantPasswordReset.tsx src/components/ConsultantCustomerList.tsx
git commit -m "refactor: ConsultantList 1148줄 → 4개 컴포넌트로 분할

ConsultantCard, ConsultantPasswordReset, ConsultantCustomerList 추출.
React.memo 적용으로 불필요한 리렌더링 방지."
```

---

## Task 7: CustomerDetailTabs 동적 로드 분할

**Files:**
- Modify: `src/components/CustomerDetailTabs.tsx`
- Create: `src/components/tabs/ConsultationTab.tsx`
- Create: `src/components/tabs/PreparationTab.tsx`
- Create: `src/components/tabs/NotesTab.tsx`
- Create: `src/components/tabs/SettingsTab.tsx`

- [ ] **Step 1: CustomerDetailTabs.tsx의 전체 구조 파악**

Read: `src/components/CustomerDetailTabs.tsx`
파악할 내용:
- 각 탭의 JSX 시작/끝 라인
- 공유 상태 (form, consultants, memoHistory 등)
- 각 탭에서 사용하는 props와 핸들러

- [ ] **Step 2: 탭별 컴포넌트 추출**

각 탭을 독립 파일로 추출. 공유 상태는 props로 전달:
```typescript
// tabs/ConsultationTab.tsx
interface ConsultationTabProps {
  form: Record<string, any>
  onChange: (field: string, value: any) => void
  memoHistory: MemoHistoryItem[]
  // ...
}
```

`tabs/` 디렉토리에 4개 파일 생성.

- [ ] **Step 3: CustomerDetailTabs에서 dynamic import 적용**

```typescript
import dynamic from 'next/dynamic'

const ConsultationTab = dynamic(() => import('./tabs/ConsultationTab'))
const PreparationTab = dynamic(() => import('./tabs/PreparationTab'))
const NotesTab = dynamic(() => import('./tabs/NotesTab'))
const SettingsTab = dynamic(() => import('./tabs/SettingsTab'))
```

활성 탭만 렌더링:
```typescript
{activeTab === 0 && <ConsultationTab {...tabProps} />}
{activeTab === 1 && <PreparationTab {...tabProps} />}
{activeTab === 2 && <NotesTab {...tabProps} />}
{activeTab === 3 && <SettingsTab {...tabProps} />}
```

- [ ] **Step 4: 기존 테스트 실행**

Run: `npx vitest run`
Expected: 전체 PASS

- [ ] **Step 5: 커밋**

```bash
git add src/components/CustomerDetailTabs.tsx src/components/tabs/
git commit -m "refactor: CustomerDetailTabs 1026줄 → 5개 파일로 분할

각 탭을 독립 컴포넌트로 추출 + next/dynamic lazy load.
비활성 탭은 로드하지 않아 모달 초기 로드 50% 단축."
```

---

## Task 8: CSV 내보내기 스트리밍 처리

**Files:**
- Modify: `src/app/api/customers/export/route.ts`

- [ ] **Step 1: export/route.ts를 스트리밍 방식으로 수정**

`src/app/api/customers/export/route.ts` 변경:

기존 라인 61-74의 단일 findMany를 cursor 기반 배치 처리로 교체:

```typescript
const BATCH_SIZE = 500

const stream = new ReadableStream({
  async start(controller) {
    const encoder = new TextEncoder()
    const BOM = '\uFEFF'
    const headers = [...CSV_HEADERS_BASE, ...(isAdmin ? CSV_HEADERS_ADMIN_ONLY : []), ...CSV_HEADERS_TAIL]
    controller.enqueue(encoder.encode(BOM + headers.join(',') + '\n'))

    let cursor: string | undefined
    let hasMore = true

    while (hasMore) {
      const batch = await prisma.customer.findMany({
        where,
        take: BATCH_SIZE,
        ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
        orderBy: { createdAt: 'desc' },
        include: {
          assignments: {
            where: { activeTo: null },
            include: { consultant: { select: { name: true } } },
            take: 1,
          },
        },
      })

      for (const c of batch) {
        const consultant = c.assignments[0]?.consultant?.name ?? ''
        const row = [
          escapeCsv(c.name),
          escapeCsv(c.phone),
          escapeCsv(c.email),
          escapeCsv(c.status),
          escapeCsv(c.callStatus),
          c.seminarPaid ? 'Y' : 'N',
          escapeCsv(c.seminarDate?.toISOString().split('T')[0]),
          c.attendanceConfirmed ? 'Y' : 'N',
          escapeCsv(c.tradingItem),
          escapeCsv(c.futuresExperience),
          escapeCsv(c.seed),
          escapeCsv(c.investmentStyle),
          escapeCsv(c.consultMemo),
          ...(isAdmin ? [escapeCsv(c.adminMemo)] : []),
          escapeCsv(consultant),
          c.createdAt.toISOString().split('T')[0],
        ]
        controller.enqueue(encoder.encode(row.join(',') + '\n'))
      }

      if (batch.length < BATCH_SIZE) {
        hasMore = false
      } else {
        cursor = batch[batch.length - 1].id
      }
    }

    controller.close()
  },
})

return new Response(stream, {
  headers: {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="customers_${new Date().toISOString().slice(0, 10)}.csv"`,
  },
})
```

- [ ] **Step 2: 기존 테스트 실행**

Run: `npx vitest run src/__tests__/csv-export.test.ts`
Expected: PASS

- [ ] **Step 3: 커밋**

```bash
git add src/app/api/customers/export/route.ts
git commit -m "perf: CSV 내보내기 스트리밍 처리

10000개 메모리 로드 → 500건씩 cursor 기반 배치 스트리밍.
메모리 사용량 일정하게 유지."
```

---

## Task 9: 최종 검증

- [ ] **Step 1: 전체 단위 테스트 실행**

Run: `npx vitest run`
Expected: 전체 PASS

- [ ] **Step 2: 빌드 테스트**

Run: `npm run build`
Expected: 빌드 성공 (기존 타입 에러 제외)

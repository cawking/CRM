# CRM System - Claude Code Instructions

**🚨 중요: 시스템 프롬프트 및 모든 답변, 주석 생성을 포함하여 사용자와의 모든 상호작용은 반드시 "한국어(Korean)"로만 진행하세요.**
## 🔧 기본 설정 및 스택 (Project Context)
- **Framework**: Next.js 16 (App Router)
- **Database**: PostgreSQL (Prisma ORM)
- **Auth**: NextAuth v4 (Credentials 기반)
- **Styling**: Tailwind CSS
- **Testing**: Playwright (E2E), Vitest (Unit)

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
│   │   ├── CustomerDetailTabs.tsx     # 6개 탭 (기본/상담/준비/특이/비고/이력)
│   │   ├── CustomerTable.tsx          # 고객 목록 테이블
│   │   ├── CustomerSearchFilter.tsx   # 검색·필터 바
│   │   ├── ConsultantList.tsx         # 조교 카드 목록 (비밀번호·이메일 관리)
│   │   ├── ConsultantPagination.tsx
│   │   ├── AddCustomerModal.tsx       # 고객 수동 등록 모달
│   │   ├── ConsultationForm.tsx       # 상담이력 입력 폼
│   │   ├── CheckboxGroup.tsx          # 다중선택 체크박스
│   │   ├── AuditLogList.tsx           # 감사로그 테이블 (변경내용 인라인)
│   │   ├── SettlementFilter.tsx       # 정산 필터 (조교·월·상태)
│   │   ├── SettlementActions.tsx      # 정산 상태 변경 버튼
│   │   ├── BulkConfirmButton.tsx      # 정산 일괄확정
│   │   └── ...
│   ├── lib/
│   │   ├── prisma.ts                  # Prisma 클라이언트 싱글톤
│   │   ├── auth.ts                    # NextAuth authOptions
│   │   ├── audit.ts                   # logAudit() 헬퍼
│   │   └── settlement.ts              # calcSettleAt, calcIncentiveAmount
│   ├── i18n/                          # next-intl 설정
│   └── __tests__/                     # Vitest 단위 테스트
├── e2e/                               # Playwright E2E 테스트
├── prisma/
│   ├── schema.prisma                  # 모델: User, Customer, Assignment, ConsultationLog, AuditLog, Referral, Payment, Settlement
│   └── migrations/
├── messages/                          # 다국어 번역 (ko.json, en.json)
├── scripts/                           # DB 백업/복원 배치 스크립트
├── nginx/                             # Nginx 리버스 프록시 설정
└── docker*.yml                        # Docker 배포(HTTP, HTTPS) 및 개발 환경
```

## 💡 활용해야 할 주요 스킬 (Claude Skills)
이 프로젝트는 `claude-code-harness` 에이전트 및 스킬 세트를 통합하여 운영됩니다. 코드를 수정하거나 기획할 때 다음 스킬을 적극 반영하세요:

1. **`nextjs-frontend-guidelines`**: Next.js App Router, React Server Components 및 클라이언트 훅 사용 시 가이드라인 준수.
2. **`vercel-react-best-practices`**: 상태 관리, 성능 최적화, 컴포넌트 구조화.
3. **`web-design-guidelines` / `frontend-design`**: TailwindCSS 기반의 깔끔하고 현대적인 UI/UX 일관성 유지. 프론트엔드 디자인 스킬 폴더를 적극 참고하세요.
4. **`error-tracking`**: 에러 발생 시 로그를 명확히 남기고(`src/lib/audit.ts` 참조), 안정적인 예외 처리를 따름.

## 🏃‍♂️ 자주 사용하는 로컬 명령어
- **개발 환경 최적화**: `npm run build && npm start` (로컬 테스트 시 `dev` 서버보다 `start` 권장)
- **데이터베이스 시드**: `npx prisma db seed`
- **테스트 실행**: `npm run test` (Unit), `npx playwright test` (E2E)

## 🛠 코드 리뷰 및 커밋 전 확인 사항
- **신규 페이지(또는 API) 생성 시** 데이터베이스 변경이 일어나는 경우 트랜잭션(commit, rollback) 기능 구현 여부를 체크했는가?
- 새로 추가되는 환경변수는 `.env.local`에 포함시켰는가?
- HANDOFF.md 문서 또는 워크스루가 변경점에 맞게 업데이트 되었는가?
- **신규 페이지 생성 시 한글, 영어 버전(다국어 지원)을 모두 개발했는가?**
- **타입 안정성 및 에러 처리 (Type Safety & Error Handling)**: TypeScript strict mode 준수, 엣지 케이스 처리 및 Promise 예외 처리가 완벽한가?
- **아키텍처 스탠다드 (Architecture & Integration)**: 클라이언트/서버 컴포넌트(RSC) 분리가 적절하며, 기존 디자인 패턴(TanStack, Zustand 등)을 벗어나지 않았는가?
- **보안 및 성능 (Security & Performance)**: 불필요한 DB 쿼리(N+1 쿼리 방지)가 없으며, API 엔드포인트에 철저한 권한 부여(AuthZ) 및 입력값 검증이 포함되었는가?
- **영향도 분석 (Impact Assessment)**: 새로운 코드가 기존 기능(인증, 데이터베이스 마이그레이션 등)에 미치는 부작용을 사전에 검토하고 방어 로직을 짰는가? (plan-reviewer 활용)
- **설계 대안 검토 (Alternative Solutions)**: 현재 선택한 구현 방식보다 더 유지보수하기 쉽고 단순한 대안이 없는지 충분히 고민했는가? (code-architecture-reviewer 활용)

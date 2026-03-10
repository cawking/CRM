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
│   ├── app/                 # Next.js App Router (페이지, 라우트 API)
│   ├── components/          # 공통 UI 컴포넌트
│   ├── lib/                 # Prisma 인스턴스, 인증 설정 등 시스템 유틸리티
│   ├── i18n/                # 다국어 미들웨어 및 세팅
│   └── __tests__/           # Vitest 단위 테스트
├── e2e/                     # Playwright E2E 테스트
├── prisma/                  # 데이터베이스 스키마 및 마이그레이션 (`schema.prisma`)
├── messages/                # 다국어 번역 json 파일 (`ko.json`, `en.json`)
├── scripts/                 # DB 백업/복원 및 CI/CD 배치 스크립트
├── nginx/                   # Nginx 리버스 프록시 설정
└── docker*.yml              # Docker 배포(HTTP, HTTPS) 및 개발 환경 파일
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

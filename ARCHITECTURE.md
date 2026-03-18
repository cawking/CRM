# 🏗 CRM System Architecture

## 📐 시스템 아키텍처 개요

```mermaid
graph TB
    subgraph "Client Layer"
        B[브라우저]
        M[모바일 웹]
    end

    subgraph "Presentation Layer"
        N[Next.js 16 App Router]
        RSC[React Server Components]
        CC[Client Components]
    end

    subgraph "Application Layer"
        API[API Routes]
        MW[Middleware]
        AUTH[NextAuth.js]
    end

    subgraph "Data Layer"
        PRISMA[Prisma ORM]
        CACHE[React.cache]
    end

    subgraph "Storage Layer"
        PG[(PostgreSQL)]
        REDIS[(Redis - 예정)]
    end

    subgraph "External Services"
        STRIPE[Stripe API]
        LINKCELL[Linkcell Webhook]
        EMAIL[Email Service]
    end

    B --> N
    M --> N
    N --> RSC
    N --> CC
    RSC --> API
    CC --> API
    API --> MW
    MW --> AUTH
    API --> PRISMA
    RSC --> CACHE
    CACHE --> PRISMA
    PRISMA --> PG
    API --> STRIPE
    LINKCELL --> API
    API --> EMAIL
```

## 🎯 핵심 설계 원칙

### 1. **Server-First Architecture**
- React Server Components를 기본으로 사용
- 클라이언트 컴포넌트는 필요한 경우만 사용
- 초기 로딩 성능 최적화

### 2. **Type Safety**
- TypeScript strict 모드
- Prisma 타입 생성
- Zod 스키마 검증

### 3. **Performance Optimization**
- 병렬 데이터 페칭
- 동적 임포트와 코드 스플리팅
- 이미지 및 폰트 최적화

### 4. **Security by Design**
- 역할 기반 접근 제어 (RBAC)
- 입력값 검증 및 살균
- CSRF/XSS 방어

## 📁 디렉토리 구조

```
src/
├── app/                      # Next.js App Router
│   ├── (auth)/              # 인증 관련 라우트
│   ├── api/                 # API 엔드포인트
│   ├── dashboard/           # 대시보드 페이지
│   └── globals.css          # 전역 스타일
│
├── components/              # React 컴포넌트
│   ├── ui/                  # 기본 UI 컴포넌트
│   ├── forms/               # 폼 컴포넌트
│   └── layouts/             # 레이아웃 컴포넌트
│
├── lib/                     # 유틸리티 및 설정
│   ├── auth.ts             # 인증 설정
│   ├── prisma.ts           # DB 클라이언트
│   ├── cache.ts            # 캐싱 유틸리티
│   └── utils.ts            # 헬퍼 함수
│
├── hooks/                   # 커스텀 React 훅
├── types/                   # TypeScript 타입 정의
└── middleware.ts           # Next.js 미들웨어
```

## 🔄 데이터 흐름

### 1. **서버 사이드 렌더링 (SSR)**
```typescript
// Server Component
async function CustomersPage() {
  // 병렬 데이터 페칭
  const [customers, stats] = await Promise.all([
    getCustomers(),
    getStats()
  ])

  return <CustomerTable data={customers} stats={stats} />
}
```

### 2. **클라이언트 사이드 상호작용**
```typescript
// Client Component
'use client'
function CustomerDetailModal() {
  const [data, setData] = useState()

  // 동적 데이터 로딩
  useEffect(() => {
    fetchCustomerDetail(id).then(setData)
  }, [id])

  return <Modal>{/* ... */}</Modal>
}
```

### 3. **API 라우트 패턴**
```typescript
// app/api/customers/route.ts
export async function GET(request: Request) {
  // 인증 확인
  const session = await getServerSession()
  if (!session) return NextResponse.json({}, { status: 401 })

  // 데이터 조회
  const customers = await prisma.customer.findMany({
    where: buildWhereClause(request),
    include: { assignments: true }
  })

  return NextResponse.json(customers)
}
```

## 🗄 데이터베이스 스키마

### 핵심 모델 관계
```prisma
model User {
  id          String   @id @default(cuid())
  email       String   @unique
  role        Role     @default(CONSULTANT)
  assignments Assignment[]
  auditLogs   AuditLog[]
}

model Customer {
  id          String   @id @default(cuid())
  name        String
  phone       String?
  status      Status   @default(PENDING)
  assignments Assignment[]
  logs        ConsultationLog[]
}

model Assignment {
  id           String    @id @default(cuid())
  customerId   String
  consultantId String
  customer     Customer  @relation(...)
  consultant   User      @relation(...)

  @@unique([customerId, consultantId])
}
```

## 🔐 인증 및 권한 관리

### NextAuth 설정
```typescript
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      async authorize(credentials) {
        // 사용자 검증
        const user = await validateUser(credentials)
        if (user) return user
        return null
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role
      }
      return token
    },
    async session({ session, token }) {
      session.user.role = token.role
      return session
    }
  }
}
```

### 미들웨어 보호
```typescript
export function middleware(request: NextRequest) {
  const token = await getToken({ req: request })

  // 인증 확인
  if (!token) {
    return NextResponse.redirect('/login')
  }

  // 역할 기반 접근 제어
  if (request.nextUrl.pathname.startsWith('/dashboard/admin')) {
    if (token.role !== 'ADMIN') {
      return NextResponse.redirect('/dashboard')
    }
  }
}
```

## ⚡ 성능 최적화

### 1. **React.cache() 사용**
```typescript
export const getCachedCustomers = cache(async (where: any) => {
  return prisma.customer.findMany({ where })
})
```

### 2. **동적 임포트**
```typescript
const CustomerDetailModal = dynamic(
  () => import('@/components/CustomerDetailModal'),
  {
    loading: () => <Skeleton />,
    ssr: false
  }
)
```

### 3. **이미지 최적화**
```tsx
<Image
  src="/logo.png"
  alt="Logo"
  width={200}
  height={50}
  priority
  placeholder="blur"
/>
```

## 🎨 UI/UX 아키텍처

### Aurora Design System
```css
:root {
  /* Surface Colors */
  --aurora-bg: #06060A;
  --aurora-surface-1: #0C0C12;
  --aurora-surface-2: #12121A;
  --aurora-surface-3: #1A1A24;

  /* Primary Colors */
  --aurora-primary: #818CF8;
  --aurora-primary-light: #A5B4FC;

  /* Accent Colors */
  --aurora-teal: #2DD4BF;
  --aurora-amber: #FBBF24;
  --aurora-rose: #FB7185;
  --aurora-emerald: #34D399;
}
```

### 컴포넌트 계층 구조
```
<DashboardLayout>                    // Server Component
  <Sidebar />                        // Server Component
  <main>
    <CustomerStatCards />           // Server Component
    <CustomerSearchFilter />        // Client Component (상호작용)
    <CustomerTable>                 // Server Component
      <CustomerRow />              // Server Component
      <CustomerDetailModal />      // Client Component (동적 로딩)
    </CustomerTable>
  </main>
</DashboardLayout>
```

## 🚀 배포 아키텍처

### Docker Compose 구성
```yaml
services:
  nginx:
    ports: ["80:80", "443:443"]
    networks: [frontend]

  app:
    build: .
    networks: [frontend, backend]
    environment:
      - DATABASE_URL
      - NEXTAUTH_SECRET

  db:
    image: postgres:16
    networks: [backend]
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:  # 향후 추가 예정
    image: redis:7
    networks: [backend]
```

### CI/CD 파이프라인
```mermaid
graph LR
    A[Push to Main] --> B[GitHub Actions]
    B --> C[Run Tests]
    C --> D[Build Docker Image]
    D --> E[Push to Registry]
    E --> F[Deploy to Server]
    F --> G[Health Check]
```

## 📊 모니터링 및 관찰성

### 로깅 전략
- **Application Logs**: Winston/Pino
- **Error Tracking**: Sentry (예정)
- **Performance Monitoring**: Vercel Analytics

### 메트릭 수집
- 응답 시간
- 데이터베이스 쿼리 성능
- API 엔드포인트 사용률
- 사용자 세션 분석

## 🔄 확장성 고려사항

### 수평 확장
- 상태를 서버에 저장하지 않음 (Stateless)
- 세션은 JWT 토큰으로 관리
- 데이터베이스 커넥션 풀링

### 캐싱 전략
1. **브라우저 캐싱**: 정적 자산
2. **CDN 캐싱**: 이미지 및 폰트
3. **애플리케이션 캐싱**: React.cache()
4. **데이터베이스 캐싱**: Redis (계획)

## 🛡 보안 아키텍처

### 보안 계층
1. **네트워크**: Nginx 리버스 프록시
2. **애플리케이션**: NextAuth 인증
3. **API**: 입력값 검증, Rate Limiting
4. **데이터베이스**: Prepared Statements

### 보안 체크리스트
- [ ] HTTPS 전용
- [ ] CSRF 토큰
- [ ] XSS 방어
- [ ] SQL Injection 방지
- [ ] 민감 데이터 암호화
- [ ] 감사 로깅

## 📈 향후 개선 계획

### 단기 (1-3개월)
- Redis 캐싱 레이어 추가
- WebSocket 실시간 업데이트
- 고급 검색 및 필터링

### 중기 (3-6개월)
- 마이크로서비스 아키텍처 전환
- GraphQL API 추가
- 모바일 앱 개발

### 장기 (6-12개월)
- AI/ML 기반 고객 인사이트
- 다중 테넌트 지원
- 글로벌 CDN 배포

---

**마지막 업데이트**: 2026년 3월 18일
**문서 버전**: 2.0.0
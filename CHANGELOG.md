# 📝 Changelog

이 프로젝트의 모든 주요 변경사항은 이 파일에 문서화됩니다.
형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.0.0/)를 기반으로 하며,
[Semantic Versioning](https://semver.org/lang/ko/)을 따릅니다.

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
   ADMIN_SEED_EMAIL=admin@admin.com  # 변경됨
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
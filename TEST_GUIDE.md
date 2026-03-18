# CRM 시스템 테스트 및 모듈 기동 가이드

이 문서는 CRM 시스템의 각 모니터링/기능 모듈을 기동하고 테스트하는 방법을 정리합니다.

---

## 1. 전제 조건 (Prerequisites)

- **Node.js**: v20 이상
- **PostgreSQL**: v16 이상 (실행 중이어야 함)
- **환경 변수**: `.env.local` 파일에 `DATABASE_URL`, `NEXTAUTH_SECRET` 등이 설정되어 있어야 함

---

## 2. 모듈 기동 방법

### A. 로컬 개발 모드 (권장: 빠른 수정 확인)
코드 수정 시 즉시 반영되는 모드입니다.
```bash
cd crm-system
# DB 마이그레이션 (필요시)
npx prisma migrate dev
# 개발 서버 실행
npm run dev
```
접속 주소: [http://localhost:3000](http://localhost:3000)

### B. 로컬 프로덕션 모드 (권장: 실제 배포 환경 테스트)
최적화된 빌드로 실행하며, 배포 전 최종 확인용으로 적합합니다.
```bash
cd crm-system
# 빌드 수행
npm run build
# 서버 시작
npm run start
```
접속 주소: [http://localhost:3000](http://localhost:3000)

---

## 3. 테스트 실행 방법

### A. 단위 테스트 (Unit Tests)
비즈니스 로직, 유틸리티 함수 등의 무결성을 검증합니다.
```bash
cd crm-system
npx vitest run
```
현재 총 24개의 테스트 케이스가 작성되어 있습니다.

### B. E2E 테스트 (Playwright)
실제 브라우저 환경에서 사용자 시나리오(로그인, 고객 등록, 상담 기록 등)를 처음부터 끝까지 검증합니다.
**⚠️ 주의: 서버(npm run dev 또는 npm start)가 먼저 실행 중이어야 합니다.**
```bash
cd crm-system
npx playwright test
```
현재 총 72개의 테스트 케이스가 작성되어 있으며, 전체 통과 시 약 2~3분이 소요됩니다.

---

## 4. 팁 및 주의사항

1. **포트 충돌**: 챗봇 서버(`server.py`)를 함께 실행 중이라면 포트 3000번이 겹칠 수 있습니다. 이 경우 환경변수로 포트를 변경하세요.
   ```bash
   PORT=3001 npm start
   ```
2. **DB 초기화**: 테스트 데이터가 꼬였을 경우 시드 데이터를 다시 밀어 넣을 수 있습니다.
   ```bash
   node prisma/seed.js
   ```
3. **E2E 리포트 확인**: 테스트 실패 시 상세 내용을 브라우저로 확인할 수 있습니다.
   ```bash
   npx playwright show-report
   ```

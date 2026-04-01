# 📊 CRM 시스템 데이터베이스 스키마

> **최신 업데이트**: 2026-04-01 (v2.8.0 보안 강화 + 성능 최적화 + CRUD 관통 테스트)
> **데이터베이스**: PostgreSQL 16+
> **ORM**: Prisma 7.x (PrismaPg adapter)

이 문서는 CRM 시스템의 PostgreSQL 데이터베이스 스키마 구조와 테이블 간의 관계(ERD)를 설명합니다.

---

## 📊 Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    User ||--o{ Account : "has"
    User ||--o{ Session : "has"
    User ||--o{ Assignment : "is assigned as consultant"
    User ||--o{ ConsultationLog : "writes"
    User ||--o{ AuditLog : "performs action"
    User ||--o| Referral : "owns"
    User ||--o{ Settlement : "receives"

    Customer ||--o{ Assignment : "is assigned to"
    Customer ||--o{ ConsultationLog : "has logs"
    Customer ||--o{ WebhookEvent : "triggers"
    Customer ||--o{ Payment : "makes"

    Referral ||--o{ Payment : "generates"
    Payment ||--o| Settlement : "has one"

    %% 모델 정의
    User {
        String id PK
        String email UK
        String name
        String password
        String phone "휴대전화번호"
        String bankName "은행명"
        String bankAccount "계좌번호"
        Role role "ADMIN, CONSULTANT"
        Boolean isActive
        Boolean isAssignable
        Boolean mustChangePassword
        DateTime lastSeenAt
        DateTime createdAt
    }

    Customer {
        String id PK
        String externalCustomerId UK
        String provider "default: linkcell"
        String name
        String phone
        String email
        CustomerStatus status "PENDING, ACTIVE, UNASSIGNED, CLOSED"
        DateTime deletedAt
        String version "GAS CRM 버전"
        Boolean seminarPaid "세미나 결제 여부"
        Boolean seminarSmsSent "세미나 안내 문자 발송"
        Boolean attendanceConfirmed "출석 확인"
        String callStatus "통화상태"
        DateTime seminarDate "세미나 참석일"
        String consultMemo "상담 메모 (Text)"
        String adminMemo "관리자 메모 (Text)"
        String suggestion "건의사항 (Text)"
        String tradingItem "거래종목"
        String futuresExperience "선물경험"
        String investPeriod "투자기간"
        String seed "시드"
        String investmentStyle "투자성향"
        String investmentIndicator "투자지표"
        String currentConcern "현재 고민 (Text)"
        Int age "나이 (1-99)"
        String exchangeEmail "거래소 이메일"
        String exchangeJoined "거래소 가입"
        String depositStatus "입금여부"
        String alumniJoined "동문회 가입"
        String discordNickname "디스코드 닉네임"
        String discordAuthorized "디스코드 권한"
        String cafeNickname "카페 닉네임"
        String cafeUpgraded "카페 등업"
        String linkcellId "링크셀 아이디"
        String lectureAccess "강의개방"
        String clubAssigned "동아리편성"
        String note "참고사항 (Text)"
        String remarks "비고 (Text)"
        String marketingConsent "마케팅동의"
        String termsConsent "이용약관동의"
        String privacyConsent "개인정보동의"
        String utmSource "UTM 소스"
        String consultAvailDate "상담가능일정"
        String consultAvailTime "상담가능시간"
        String consultAvailSlot "상담가능 시간대"
        String consultNote "상담 관련 비고 (Text)"
        String acquisitionChannel "유입경로"
        MembershipStatus membershipStatus "멤버십 상태"
        DateTime membershipStartDate "멤버십 시작일"
        DateTime membershipExpireDate "멤버십 만료일"
        DateTime createdAt
        DateTime updatedAt
    }

    Assignment {
        String id PK
        String customerId FK
        String consultantId FK
        DateTime activeFrom
        DateTime activeTo
        AssignmentReason reason
        String assignedByUserId
        DateTime createdAt
    }

    ConsultationLog {
        String id PK
        String customerId FK
        String authorId FK
        String content "Text"
        LogSource source "MANUAL, SYSTEM, WEBHOOK"
        String logType "이력 유형"
        String supersedesLogId "정정 대상 로그 ID"
        DateTime createdAt
    }

    WebhookEvent {
        String id PK
        String provider
        String eventId
        String eventType
        WebhookStatus status
        Json rawPayload
        DateTime processedAt
        String customerId FK
    }

    AuditLog {
        String id PK
        String actorId FK
        AuditAction action
        String targetType
        String targetId
        Json meta
        DateTime createdAt
    }

    Referral {
        String id PK
        String consultantId FK_UK
        String code UK
        DateTime createdAt
    }

    Payment {
        String id PK
        String stripeSessionId UK
        String stripeSubscriptionId
        String stripeInvoiceId UK
        String referralId FK
        String customerId FK
        Int amount
        Int membershipMonth
        PaymentStatus status "PENDING, CONFIRMED, REFUNDED, CANCELLED"
        DateTime paidAt
        DateTime settleAt
        DateTime refundedAt
        DateTime createdAt
    }

    Settlement {
        String id PK
        String consultantId FK
        String paymentId FK_UK
        Int amount
        SettlementStatus status "PENDING, CONFIRMED, PAID, CANCELLED"
        String settleMonth
        DateTime paidAt
        DateTime createdAt
    }
```

---

## 🗄️ 도메인별 테이블 상세 설명

### 1. 사용자 및 인증 관련 (Auth & Users)

*   **`User` (사용자/조교/관리자)**
    *   시스템에 로그인하는 주체입니다.
    *   `role`: `ADMIN` (관리자) 또는 `CONSULTANT` (조교) 역할을 가집니다.
    *   `isActive`: 계정 정지 여부. `false` 설정 시 활성 배정 자동 해제.
    *   `isAssignable`: 신규 고객이 자동 배정될 수 있는 상태인지 여부 (휴가/업무과다 시 휴식 처리).
    *   `mustChangePassword`: 초기 비밀번호 발급 후 강제 변경 여부 플래그.
    *   `phone`: 휴대전화번호 (한국 형식: 010/011/016~019 + 7~8자리)
    *   `bankName`, `bankAccount`: 정산 지급용 은행 정보

*   **`Account`, `Session`, `VerificationToken`**
    *   NextAuth.js v4의 표준 어댑터 모델입니다. OAuth 로그인(Google 등) 연동을 위해 존재합니다. 현재는 주로 세션(`Session`) 관리에 사용됩니다.

### 2. 핵심 비즈니스 로직 (CRM)

*   **`Customer` (고객)**
    *   외부(Linkcell 등)에서 유입되거나 수동으로 등록되는 고객 정보입니다.
    *   `status`: 상태 전이(`PENDING`대기 → `ACTIVE`상담중 → `CLOSED`종료/ `UNASSIGNED`미배정).
    *   `externalCustomerId` + `provider` 조합으로 외부 연동 시 중복 생성을 방지합니다.
    *   소프트 삭제 로직(`deletedAt`)을 사용합니다.
    *   **GAS CRM 필드 40+개**: 상담메모, 투자정보, 커뮤니티, 마케팅 관련 (상세는 ERD 참조)
    *   **DB 인덱스 7개**: `status`, `callStatus`, `seminarPaid`, `membershipStatus`, `deletedAt`, `createdAt DESC`, 복합 인덱스 (검색·필터 성능 최적화)
    *   **멤버십 관리**: `membershipStatus`, `membershipStartDate`, `membershipExpireDate`
    *   **ADMIN_ONLY 필드**: `adminMemo`, `status`, `exchangeJoined`, `depositStatus`, `alumniJoined`, `clubAssigned`, `discordAuthorized`, `cafeUpgraded`, `lectureAccess`, `marketingConsent`, `utmSource`, `name`, `phone`, `email`, `version`, `termsConsent`, `privacyConsent`, 멤버십 필드

*   **`Assignment` (배정 내역)**
    *   어떤 고객이 어떤 조교에게 담당되었는지(히스토리 포함) 기록합니다.
    *   `activeTo` 필드가 `null`이면 현재 담당자임을 의미합니다. (고객당 단 하나의 활성 배정만 존재하도록 설계)
    *   `reason`: `ROUND_ROBIN` (자동), `MANUAL_OVERRIDE` (수동 재배정) 등 배정 사유를 기록.

*   **`ConsultationLog` (상담 이력)**
    *   고객 타임라인에 표시되는 메모장 및 작업 기록입니다.
    *   **Append-only**: 한 번 작성된 로그는 UPDATE/DELETE 할 수 없으며 (DB 레벨 차단), 수정을 원할 경우 이전 로그를 무효화(`supersedesLogId`)하고 새 로그를 쓰는 버전 관리 방식을 택합니다.
    *   `source`: 조교 수기 메모(`MANUAL`), 시스템 자동 기록(`SYSTEM`), 외부 결제 연동 등(`WEBHOOK`).
    *   `logType`: 이력 유형 (선택적 분류)

### 3. 결제 및 정산 시스템 (Stripe & Settlements)

*   **`Referral` (가입 권유 코드)**
    *   조교 1명당 1개씩 보유(`code`). 고객이 이 코드로 결제 시 수수료(인센티브) 정산 대상이 됩니다.

*   **`Payment` (결제 내역)**
    *   Stripe 웹훅을 통해 들어온 구매/결제 정보입니다.
    *   `amount`: 결제 금액
    *   `settleAt`: 환불 방어 기간을 거친 후 '정산 가능' 시점으로 예약된 날짜입니다 (M+2).
    *   `membershipMonth`: 멤버십 회차 (1회차: 50,000원, 2회차+: 15,000원 인센티브)

*   **`Settlement` (정산 장부)**
    *   결제 1건(`Payment`)당 1건의 정산 상세 내역이 생성됩니다.
    *   `status`: `PENDING` (정산 대기) → `CONFIRMED` (정산 확정) → `PAID` (지급 완료). 관리자가 일괄로 상태를 변경합니다.
    *   `settleMonth`: 정산 월 (YYYY-MM 형식)
    *   `paidAt`: 지급 완료 시 타임스탬프 자동 설정
    *   **빈 상태 UI**: 정산 내역이 없을 때 조교 현황 테이블 표시 (v2.6.0)
    *   **정산 조교 필터**: Settlement 테이블에서 `distinct consultantId`로 조회하여 정산이 있는 조교만 드롭다운 표시

### 4. 시스템 운영 (System Logistics)

*   **`WebhookEvent` (웹훅 이벤트 로그)**
    *   Stripe, Linkcell 등 외부 웹훅 호출 기록입니다.
    *   동일한 웹훅이 중복 호출될 경우 멱등성(Idempotency)을 보장하기 위해 `(provider, eventId)` 조합으로 Unique 처리됩니다. (Inbox 패턴)

*   **`AuditLog` (관리자 감사 로그)**
    *   누가(Actor), 언제, 어떤 행동(Action)을 어느 대상(Target)에게 했는지 기록합니다. 고객 삭제, 재배정 등 보안 및 책임 추적을 위해 유지됩니다.
    *   `meta`: 변경사항 상세 (JSON). `CUSTOMER_UPDATED` 시 `{ customerName, changes: { field: { from, to } } }` 구조.
    *   인덱스: `createdAt(DESC)`, `targetId`

---

## 📌 주요 Enum(열거형) 타입

*   **`Role`**: `ADMIN`, `CONSULTANT`
*   **`CustomerStatus`**: `PENDING`, `ACTIVE`, `UNASSIGNED`, `CLOSED`
*   **`AssignmentReason`**: `ROUND_ROBIN`, `MANUAL_OVERRIDE`, `REASSIGN`, `UNASSIGNED`
*   **`PaymentStatus`**: `PENDING`, `CONFIRMED`, `REFUNDED`, `CANCELLED`
*   **`SettlementStatus`**: `PENDING`, `CONFIRMED`, `PAID`, `CANCELLED`
*   **`LogSource`**: `MANUAL`, `SYSTEM`, `WEBHOOK`
*   **`WebhookStatus`**: `PROCESSED`, `FAILED`
*   **`MembershipStatus`**: `FIRST_PAYMENT`, `ACTIVE`, `EXPIRED`
*   **`AuditAction`**:
    *   고객: `CUSTOMER_CREATED`, `CUSTOMER_UPDATED`, `CUSTOMER_STATUS_CHANGED`, `CUSTOMER_DELETED`, `CUSTOMER_ASSIGNED`
    *   조교: `CONSULTANT_CREATED`, `CONSULTANT_UPDATED`, `CONSULTANT_PASSWORD_RESET`, `CONSULTANT_EMAIL_CHANGED`, `CONSULTANT_PHONE_CHANGED`, `CONSULTANT_BANK_CHANGED`
    *   상담: `CONSULTATION_LOG_ADDED`

---

## 📌 테스트 데이터 현황 (2026-04-01)

| 모델 | 건수 | 비고 |
|------|------|------|
| User (조교) | 12명 | 3글자 한글 이름, 동명이인 없음 |
| User (관리자) | 1~3명 | admin@google.com |
| Customer | 50명 | 3글자 한글 이름, 동명이인 없음, 90% 조교 배정 |
| Assignment | 45건 | ROUND_ROBIN |
| Payment | 17건 | 테스트 정산 데이터 |
| Settlement | 17건 | PENDING/CONFIRMED/PAID 혼합 |

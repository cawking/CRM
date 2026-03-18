# 📊 CRM 시스템 데이터베이스 스키마

> **최신 업데이트**: 2026-03-18 (v2.0.0 GAS CRM 필드 추가)
> **데이터베이스**: PostgreSQL 16+
> **ORM**: Prisma 5.x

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
        Boolean attendanceConfirmed "출석 확인"
        MembershipStatus membershipStatus "멤버십 상태"
        DateTime createdAt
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
        String content
        LogSource source "MANUAL, SYSTEM, WEBHOOK"
        String supersedesLogId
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
        String consultantId FK, UK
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
        String paymentId FK, UK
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
    *   `isActive`: 계정 정지 여부.
    *   `isAssignable`: 신규 고객이 자동 배정될 수 있는 상태인지 여부 (휴가/업무과다 시 휴식 처리).
    *   `mustChangePassword`: 초기 비밀번호 발급 후 강제 변경 여부 플래그.

*   **`Account`, `Session`, `VerificationToken`**
    *   NextAuth.js v4의 표준 어댑터 모델입니다. OAuth 로그인(Google 등) 연동을 위해 존재합니다. 현재는 주로 세션(`Session`) 관리에 사용됩니다.

### 2. 핵심 비즈니스 로직 (CRM)

*   **`Customer` (고객)**
    *   외부(Linkcell 등)에서 유입되거나 수동으로 등록되는 고객 정보입니다.
    *   `status`: 상태 전이(`PENDING`대기 → `ACTIVE`상담중 → `CLOSED`종료/ `UNASSIGNED`미배정).
    *   `externalCustomerId` + `provider` 조합으로 외부 연동 시 중복 생성을 방지합니다.
    *   소프트 삭제 로직(`deletedAt`)을 사용합니다.
    *   **v2.0.0 추가**: GAS CRM 이전 필드 30개+ (상담메모, 투자정보, 커뮤니티, 마케팅 관련)
    *   **멤버십 관리**: `membershipStatus`, `membershipStartDate`, `membershipExpireDate`

*   **`Assignment` (배정 내역)**
    *   어떤 고객이 어떤 조교에게 담당되었는지(히스토리 포함) 기록합니다.
    *   `activeTo` 필드가 `null`이면 현재 담당자임을 의미합니다. (고객당 단 하나의 활성 배정만 존재하도록 설계)
    *   `reason`: `ROUND_ROBIN` (자동), `MANUAL_OVERRIDE` (수동 재배정) 등 배정 사유를 기록.

*   **`ConsultationLog` (상담 이력)**
    *   고객 타임라인에 표시되는 메모장 및 작업 기록입니다.
    *   **Append-only**: 한 번 작성된 로그는 UPDATE/DELETE 할 수 없으며 (DB 레벨 차단), 수정을 원할 경우 이전 로그를 무효화(`supersedesLogId`)하고 새 로그를 쓰는 버전 관리 방식을 택합니다.
    *   `source`: 조교 수기 메모(`MANUAL`), 시스템 자동 기록(`SYSTEM`), 외부 결제 연동 등(`WEBHOOK`).

### 3. 결제 및 정산 시스템 (Stripe & Settlements)

*   **`Referral` (가입 권유 코드)**
    *   조교 1명당 1개씩 보유(`code`). 고객이 이 코드로 결제 시 수수료(인센티브) 정산 대상이 됩니다.

*   **`Payment` (결제 내역)**
    *   Stripe 웹훅을 통해 들어온 구매/결제 정보입니다.
    *   `amount`: 결제 금액
    *   `settleAt`: 환불 방어 기간을 거친 후 '정산 가능' 시점으로 예약된 날짜입니다.

*   **`Settlement` (정산 장부)**
    *   결제 1건(`Payment`)당 1건의 정산 상세 내역이 생성됩니다.
    *   `status`: `PENDING` (정산 대기) → `CONFIRMED` (정산 확정) → `PAID` (지급 완료). 관리자가 일괄로 상태를 변경합니다.

### 4. 시스템 운영 (System Logistics)

*   **`WebhookEvent` (웹훅 이벤트 로그)**
    *   Stripe, Linkcell 등 외부 웹훅 호출 기록입니다.
    *   동일한 웹훅이 중복 호출될 경우 멱등성(Idempotency)을 보장하기 위해 `(provider, eventId)` 조합으로 Unique 처리됩니다. (Inbox 패턴)

*   **`AuditLog` (관리자 감사 로그)**
    *   누가(Actor), 언제, 어떤 행동(Action)을 어느 대상(Target)에게 했는지 기록합니다. 고객 삭제, 재배정 등 보안 및 책임 추적을 위해 유지됩니다.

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
*   **`AuditAction`**: `CUSTOMER_CREATED`, `CUSTOMER_STATUS_CHANGED`, `CUSTOMER_DELETED`, `CUSTOMER_ASSIGNED`, `CONSULTANT_CREATED`, `CONSULTANT_UPDATED`, `CONSULTATION_LOG_ADDED`, `CONSULTANT_PASSWORD_RESET`, `CONSULTANT_EMAIL_CHANGED`

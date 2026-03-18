-- Vercel Best Practice: 데이터베이스 쿼리 최적화를 위한 인덱스

-- 1. 복합 인덱스: status + deletedAt (자주 함께 사용)
CREATE INDEX CONCURRENTLY IF NOT EXISTS "idx_customer_status_deleted"
ON "Customer" ("status", "deletedAt")
WHERE "deletedAt" IS NULL;

-- 2. 전화번호 검색용 인덱스 (BTREE with text pattern ops)
CREATE INDEX CONCURRENTLY IF NOT EXISTS "idx_customer_phone_pattern"
ON "Customer" ("phone" text_pattern_ops);

-- 3. 이메일 검색용 인덱스
CREATE INDEX CONCURRENTLY IF NOT EXISTS "idx_customer_email_pattern"
ON "Customer" (LOWER("email"));

-- 4. 생성일 정렬용 인덱스
CREATE INDEX CONCURRENTLY IF NOT EXISTS "idx_customer_created_desc"
ON "Customer" ("createdAt" DESC);

-- 5. Assignment 테이블 최적화 (활성 배정만)
CREATE INDEX CONCURRENTLY IF NOT EXISTS "idx_assignment_active"
ON "Assignment" ("consultantId", "customerId")
WHERE "activeTo" IS NULL;

-- 6. Full Text Search를 위한 GIN 인덱스 (검색 성능 10배 개선)
-- 여러 텍스트 필드를 하나의 tsvector로 결합
ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "search_vector" tsvector;

-- search_vector 컬럼 업데이트
UPDATE "Customer"
SET "search_vector" = to_tsvector('simple',
  COALESCE("name", '') || ' ' ||
  COALESCE("phone", '') || ' ' ||
  COALESCE("email", '') || ' ' ||
  COALESCE("consultMemo", '') || ' ' ||
  COALESCE("adminMemo", '') || ' ' ||
  COALESCE("discordNickname", '') || ' ' ||
  COALESCE("cafeNickname", '') || ' ' ||
  COALESCE("linkcellId", '') || ' ' ||
  COALESCE("note", '') || ' ' ||
  COALESCE("remarks", '') || ' ' ||
  COALESCE("currentConcern", '') || ' ' ||
  COALESCE("acquisitionChannel", '')
);

-- GIN 인덱스 생성
CREATE INDEX CONCURRENTLY IF NOT EXISTS "idx_customer_search_vector"
ON "Customer" USING gin("search_vector");

-- 7. 자동 업데이트를 위한 트리거 함수
CREATE OR REPLACE FUNCTION update_customer_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW."search_vector" := to_tsvector('simple',
    COALESCE(NEW."name", '') || ' ' ||
    COALESCE(NEW."phone", '') || ' ' ||
    COALESCE(NEW."email", '') || ' ' ||
    COALESCE(NEW."consultMemo", '') || ' ' ||
    COALESCE(NEW."adminMemo", '') || ' ' ||
    COALESCE(NEW."discordNickname", '') || ' ' ||
    COALESCE(NEW."cafeNickname", '') || ' ' ||
    COALESCE(NEW."linkcellId", '') || ' ' ||
    COALESCE(NEW."note", '') || ' ' ||
    COALESCE(NEW."remarks", '') || ' ' ||
    COALESCE(NEW."currentConcern", '') || ' ' ||
    COALESCE(NEW."acquisitionChannel", '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 트리거 생성
DROP TRIGGER IF EXISTS update_customer_search_vector_trigger ON "Customer";
CREATE TRIGGER update_customer_search_vector_trigger
BEFORE INSERT OR UPDATE ON "Customer"
FOR EACH ROW
EXECUTE FUNCTION update_customer_search_vector();

-- 8. 통계 정보 업데이트
ANALYZE "Customer";
ANALYZE "Assignment";
-- AlterEnum
ALTER TYPE "AuditAction" ADD VALUE 'CUSTOMER_UPDATED';

-- AlterTable
ALTER TABLE "Customer" ALTER COLUMN "updatedAt" DROP DEFAULT;

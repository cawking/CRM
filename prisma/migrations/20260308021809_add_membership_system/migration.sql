-- CreateEnum
CREATE TYPE "MembershipStatus" AS ENUM ('FIRST_PAYMENT', 'ACTIVE', 'EXPIRED');

-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "membershipExpireDate" TIMESTAMP(3),
ADD COLUMN     "membershipStartDate" TIMESTAMP(3),
ADD COLUMN     "membershipStatus" "MembershipStatus";

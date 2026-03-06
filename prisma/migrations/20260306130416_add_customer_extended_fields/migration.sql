/*
  Warnings:

  - Added the required column `updatedAt` to the `Customer` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "ConsultationLog" ADD COLUMN     "logType" TEXT;

-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "acquisitionChannel" TEXT,
ADD COLUMN     "adminMemo" TEXT,
ADD COLUMN     "age" INTEGER,
ADD COLUMN     "alumniJoined" TEXT,
ADD COLUMN     "attendanceConfirmed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "cafeNickname" TEXT,
ADD COLUMN     "cafeUpgraded" TEXT,
ADD COLUMN     "callStatus" TEXT,
ADD COLUMN     "clubAssigned" TEXT,
ADD COLUMN     "consultAvailDate" TEXT,
ADD COLUMN     "consultAvailSlot" TEXT,
ADD COLUMN     "consultAvailTime" TEXT,
ADD COLUMN     "consultMemo" TEXT,
ADD COLUMN     "consultNote" TEXT,
ADD COLUMN     "currentConcern" TEXT,
ADD COLUMN     "depositStatus" TEXT,
ADD COLUMN     "discordAuthorized" TEXT,
ADD COLUMN     "discordNickname" TEXT,
ADD COLUMN     "exchangeEmail" TEXT,
ADD COLUMN     "exchangeJoined" TEXT,
ADD COLUMN     "futuresExperience" TEXT,
ADD COLUMN     "investmentIndicator" TEXT,
ADD COLUMN     "investmentStyle" TEXT,
ADD COLUMN     "lectureAccess" TEXT,
ADD COLUMN     "linkcellId" TEXT,
ADD COLUMN     "marketingConsent" TEXT,
ADD COLUMN     "note" TEXT,
ADD COLUMN     "privacyConsent" TEXT,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "seed" TEXT,
ADD COLUMN     "seminarDate" TIMESTAMP(3),
ADD COLUMN     "seminarPaid" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "suggestion" TEXT,
ADD COLUMN     "termsConsent" TEXT,
ADD COLUMN     "tradingItem" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
ADD COLUMN     "utmSource" TEXT,
ADD COLUMN     "version" TEXT;

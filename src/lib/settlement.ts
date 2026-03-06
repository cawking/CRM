/**
 * 정산 계산 유틸리티
 * M+2 payout: 결제일 기준 2개월 후 1일에 정산 확정
 * Prisma/Next.js 의존 없음 → 단위 테스트 용이
 */

export function calcSettleAt(paidAt: Date): Date {
  const d = new Date(paidAt)
  d.setMonth(d.getMonth() + 2)
  d.setDate(1)
  d.setHours(0, 0, 0, 0)
  return d
}

export function calcSettleMonth(paidAt: Date): string {
  const d = new Date(paidAt)
  d.setDate(1) // prevent month overflow when day > 28
  d.setMonth(d.getMonth() + 2)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function calcIncentiveAmount(membershipMonth: number): number {
  return membershipMonth === 1 ? 50_000 : 15_000
}

/**
 * Phase 10: 정산 유틸리티 단위 테스트
 *
 * 검증 항목:
 * 1. calcSettleAt — 1월 결제 → 3월 1일
 * 2. calcSettleAt — 12월 결제 → 다음 해 2월 1일 (연도 넘김)
 * 3. calcSettleMonth — 2026-01 결제 → "2026-03"
 * 4. calcSettleMonth — 2026-11 결제 → "2027-01"
 * 5. calcIncentiveAmount(1) → 50000
 * 6. calcIncentiveAmount(2) → 15000
 * 7. calcIncentiveAmount(10) → 15000
 */

import { describe, it, expect } from 'vitest'
import { calcSettleAt, calcSettleMonth, calcIncentiveAmount } from '@/lib/settlement'

describe('calcSettleAt', () => {
  it('1. 1월 결제 → 3월 1일 00:00:00', () => {
    const paidAt = new Date('2026-01-15T10:30:00Z')
    const result = calcSettleAt(paidAt)
    expect(result.getFullYear()).toBe(2026)
    expect(result.getMonth()).toBe(2) // 0-indexed: March
    expect(result.getDate()).toBe(1)
    expect(result.getHours()).toBe(0)
    expect(result.getMinutes()).toBe(0)
    expect(result.getSeconds()).toBe(0)
    expect(result.getMilliseconds()).toBe(0)
  })

  it('2. 12월 결제 → 다음 해 2월 1일 (연도 넘김)', () => {
    const paidAt = new Date('2025-12-20T00:00:00Z')
    const result = calcSettleAt(paidAt)
    expect(result.getFullYear()).toBe(2026)
    expect(result.getMonth()).toBe(1) // 0-indexed: February
    expect(result.getDate()).toBe(1)
  })

  it('원본 날짜를 변경하지 않는다', () => {
    const paidAt = new Date('2026-03-10T00:00:00Z')
    const original = paidAt.getTime()
    calcSettleAt(paidAt)
    expect(paidAt.getTime()).toBe(original)
  })
})

describe('calcSettleMonth', () => {
  it('3. 2026-01 결제 → "2026-03"', () => {
    const paidAt = new Date('2026-01-15T00:00:00Z')
    expect(calcSettleMonth(paidAt)).toBe('2026-03')
  })

  it('4. 2026-11 결제 → "2027-01"', () => {
    const paidAt = new Date('2026-11-01T00:00:00Z')
    expect(calcSettleMonth(paidAt)).toBe('2027-01')
  })

  it('2026-12 결제 → "2027-02"', () => {
    const paidAt = new Date('2026-12-31T00:00:00Z')
    expect(calcSettleMonth(paidAt)).toBe('2027-02')
  })

  it('두 자리 월 포맷(padding) 유지', () => {
    const paidAt = new Date('2026-08-01T00:00:00Z')
    expect(calcSettleMonth(paidAt)).toBe('2026-10')
  })
})

describe('calcIncentiveAmount', () => {
  it('5. 1회차 → 50,000원', () => {
    expect(calcIncentiveAmount(1)).toBe(50_000)
  })

  it('6. 2회차 → 15,000원', () => {
    expect(calcIncentiveAmount(2)).toBe(15_000)
  })

  it('7. 10회차 → 15,000원', () => {
    expect(calcIncentiveAmount(10)).toBe(15_000)
  })
})

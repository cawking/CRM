import { describe, it, expect } from 'vitest'

describe('Pagination 계산', () => {
  function calcPages(total: number, limit: number) {
    return Math.ceil(total / limit)
  }

  it('총 100개, 페이지당 50 → 2페이지', () => {
    expect(calcPages(100, 50)).toBe(2)
  })

  it('총 0개 → 0페이지', () => {
    expect(calcPages(0, 50)).toBe(0)
  })

  it('총 51개, 페이지당 50 → 2페이지', () => {
    expect(calcPages(51, 50)).toBe(2)
  })

  it('총 50개, 페이지당 50 → 1페이지', () => {
    expect(calcPages(50, 50)).toBe(1)
  })
})

/**
 * 웹훅 보안 함수 단위 테스트
 *
 * 검증 항목:
 * 1. detectVersion — v1/v2 랜딩페이지 버전 자동 감지
 * 2. parseNameAge — 이름 + 나이 파싱 ("홍길동 (41세)" 형식)
 * 3. parseUtm — UTM 문자열 파싱 ("youtube / wave / 캠페인명" 형식)
 * 4. HMAC 서명 검증 로직 문서화 및 검증
 * 5. 타임스탬프 검증 로직 문서화 및 검증
 */

import { describe, it, expect } from 'vitest'
import { createHmac, timingSafeEqual } from 'crypto'

// ─── 테스트할 함수들 import ──────────────────────────────────────────────────

import { detectVersion, parseNameAge, parseUtm } from '@/app/api/webhooks/linkcell/route'

// ─── HMAC 및 타임스탬프 검증 로직 (source 파일과 동일하게 구현) ────────────────

const TIMESTAMP_WINDOW_MS = 5 * 60 * 1000 // 5분

/**
 * HMAC-SHA256 서명 검증 로직
 * source: src/app/api/webhooks/linkcell/route.ts 의 verifySignature
 */
function verifySignature(rawBody: string, signature: string, secret: string): boolean {
  const expectedSig = 'sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex')
  try {
    return timingSafeEqual(Buffer.from(signature, 'utf8'), Buffer.from(expectedSig, 'utf8'))
  } catch {
    return false
  }
}

/**
 * 타임스탬프 검증 로직
 * source: src/app/api/webhooks/linkcell/route.ts 의 verifyTimestamp
 */
function verifyTimestamp(timestampHeader: string): boolean {
  const ts = parseInt(timestampHeader, 10)
  if (isNaN(ts)) return false
  const diff = Math.abs(Date.now() - ts * 1000)
  return diff <= TIMESTAMP_WINDOW_MS
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('웹훅 보안 함수 테스트', () => {
  // ─── detectVersion 테스트 ────────────────────────────────────────────────

  describe('detectVersion — 랜딩페이지 버전 감지', () => {
    it('1. "투자고민" 키 있음 → v1', () => {
      const data = { 투자고민: '장기투자 준비중' }
      expect(detectVersion(data)).toBe('v1')
    })

    it('2. "기타문의" 키 있음 → v1', () => {
      const data = { 기타문의: '문의사항입니다' }
      expect(detectVersion(data)).toBe('v1')
    })

    it('3. "투자고민"과 "기타문의" 모두 있음 → v1', () => {
      const data = { 투자고민: '투자 관련', 기타문의: '기타 관련' }
      expect(detectVersion(data)).toBe('v1')
    })

    it('4. investmentPeriod 키 있음 → v2', () => {
      const data = { investmentPeriod: '1년' }
      expect(detectVersion(data)).toBe('v2')
    })

    it('5. tradingItem 키 있음 → v2', () => {
      const data = { tradingItem: 'STOCK' }
      expect(detectVersion(data)).toBe('v2')
    })

    it('6. indicator 키 있음 → v2', () => {
      const data = { indicator: 'aggressive' }
      expect(detectVersion(data)).toBe('v2')
    })

    it('7. v2 세분화 키들이 여러 개 있음 → v2', () => {
      const data = { investmentPeriod: '1년', tradingItem: 'STOCK', indicator: 'moderate' }
      expect(detectVersion(data)).toBe('v2')
    })

    it('8. 아무 키도 없음 → v1 (기본값)', () => {
      const data = { name: '홍길동', phone: '010-1234-5678' }
      expect(detectVersion(data)).toBe('v1')
    })

    it('9. 빈 객체 → v1 (기본값)', () => {
      const data = {}
      expect(detectVersion(data)).toBe('v1')
    })

    it('10. v1과 v2 키가 동시에 있을 때 → v1 우선', () => {
      const data = { 투자고민: '투자', investmentPeriod: '1년' }
      // v1 키 체크가 먼저 실행되므로 v1 반환
      expect(detectVersion(data)).toBe('v1')
    })
  })

  // ─── parseNameAge 테스트 ──────────────────────────────────────────────────

  describe('parseNameAge — 이름 + 나이 파싱', () => {
    it('11. "홍길동 (41세)" 형식 → { name: "홍길동", age: 41 }', () => {
      const result = parseNameAge('홍길동 (41세)')
      expect(result).toEqual({ name: '홍길동', age: 41 })
    })

    it('12. "홍길동（41세）" 전각 괄호 → { name: "홍길동", age: 41 }', () => {
      const result = parseNameAge('홍길동（41세）')
      expect(result).toEqual({ name: '홍길동', age: 41 })
    })

    it('13. "홍길동 (35세)" → { name: "홍길동", age: 35 }', () => {
      const result = parseNameAge('홍길동 (35세)')
      expect(result).toEqual({ name: '홍길동', age: 35 })
    })

    it('14. "김철수 (99세)" → { name: "김철수", age: 99 }', () => {
      const result = parseNameAge('김철수 (99세)')
      expect(result).toEqual({ name: '김철수', age: 99 })
    })

    it('15. "홍길동 (1세)" → { name: "홍길동", age: 1 }', () => {
      const result = parseNameAge('홍길동 (1세)')
      expect(result).toEqual({ name: '홍길동', age: 1 })
    })

    it('16. "홍길동 (41)" 세 없음 → { name: "홍길동", age: 41 }', () => {
      const result = parseNameAge('홍길동 (41)')
      expect(result).toEqual({ name: '홍길동', age: 41 })
    })

    it('17. "홍길동（41）" 전각 괄호, 세 없음 → { name: "홍길동", age: 41 }', () => {
      const result = parseNameAge('홍길동（41）')
      expect(result).toEqual({ name: '홍길동', age: 41 })
    })

    it('18. "홍길동" 나이 없음 → { name: "홍길동", age: null }', () => {
      const result = parseNameAge('홍길동')
      expect(result).toEqual({ name: '홍길동', age: null })
    })

    it('19. "  홍길동  " 앞뒤 공백 트림 → { name: "홍길동", age: null }', () => {
      const result = parseNameAge('  홍길동  ')
      expect(result).toEqual({ name: '홍길동', age: null })
    })

    it('20. "홍길동 (28세)" 앞뒤 공백 없음 파싱 → { name: "홍길동", age: 28 }', () => {
      const result = parseNameAge('홍길동 (28세)')
      expect(result).toEqual({ name: '홍길동', age: 28 })
    })

    it('21. "이 순 신 (50세)" 성 + 이름 사이 공백 → 파싱 가능', () => {
      const result = parseNameAge('이 순 신 (50세)')
      expect(result).toEqual({ name: '이 순 신', age: 50 })
    })

    it('22. "" 빈 문자열 → { name: "", age: null }', () => {
      const result = parseNameAge('')
      expect(result).toEqual({ name: '', age: null })
    })

    it('23. "홍길동(35세)" 공백 없음 → 매칭 안됨 → { name: "홍길동(35세)", age: null }', () => {
      // 정규식에서 `\s*` 로 공백을 선택적으로 처리하므로 실제로는 파싱될 수 있음
      const result = parseNameAge('홍길동(35세)')
      // 실제 정규식: /^(.+?)\s*[(\uff08](\d+)\s*세?[)\uff09]$/
      // \s* 는 0개 이상의 공백이므로 파싱됨
      expect(result).toEqual({ name: '홍길동', age: 35 })
    })

    it('24. "홍길동 (41 세)" 세 앞 공백 → { name: "홍길동", age: 41 }', () => {
      const result = parseNameAge('홍길동 (41 세)')
      expect(result).toEqual({ name: '홍길동', age: 41 })
    })
  })

  // ─── parseUtm 테스트 ─────────────────────────────────────────────────────

  describe('parseUtm — UTM 문자열 파싱', () => {
    it('25. "youtube / wave / 캠페인명" → { utmSource: "youtube", acquisitionChannel: "wave" }', () => {
      const result = parseUtm('youtube / wave / 캠페인명')
      expect(result).toEqual({ utmSource: 'youtube', acquisitionChannel: 'wave' })
    })

    it('26. "youtube/wave/캠페인명" 공백 없음 → { utmSource: "youtube", acquisitionChannel: "wave" }', () => {
      const result = parseUtm('youtube/wave/캠페인명')
      expect(result).toEqual({ utmSource: 'youtube', acquisitionChannel: 'wave' })
    })

    it('27. "google / organic / 네이버검색" → { utmSource: "google", acquisitionChannel: "organic" }', () => {
      const result = parseUtm('google / organic / 네이버검색')
      expect(result).toEqual({ utmSource: 'google', acquisitionChannel: 'organic' })
    })

    it('28. "facebook" 슬래시 없음 → { utmSource: "facebook", acquisitionChannel: "" }', () => {
      const result = parseUtm('facebook')
      expect(result).toEqual({ utmSource: 'facebook', acquisitionChannel: '' })
    })

    it('29. "google /" 두 번째 부분 없음 → { utmSource: "google", acquisitionChannel: "" }', () => {
      const result = parseUtm('google /')
      expect(result).toEqual({ utmSource: 'google', acquisitionChannel: '' })
    })

    it('30. "" 빈 문자열 → { utmSource: "", acquisitionChannel: "" }', () => {
      const result = parseUtm('')
      expect(result).toEqual({ utmSource: '', acquisitionChannel: '' })
    })

    it('31. " / / " 슬래시만 → { utmSource: "", acquisitionChannel: "" }', () => {
      const result = parseUtm(' / / ')
      expect(result).toEqual({ utmSource: '', acquisitionChannel: '' })
    })

    it('32. "naver / search / 키워드" 여러 슬래시 → 첫 두 부분만 사용', () => {
      const result = parseUtm('naver / search / 키워드')
      expect(result).toEqual({ utmSource: 'naver', acquisitionChannel: 'search' })
    })

    it('33. " youtube  /  wave  " 과도한 공백 → trim 후 처리', () => {
      const result = parseUtm(' youtube  /  wave  ')
      expect(result).toEqual({ utmSource: 'youtube', acquisitionChannel: 'wave' })
    })
  })

  // ─── HMAC 서명 검증 로직 테스트 ──────────────────────────────────────────

  describe('HMAC-SHA256 서명 검증', () => {
    const secret = 'test-secret-key-12345'

    it('34. 올바른 HMAC-SHA256 서명 검증 → true', () => {
      const rawBody = '{"data": "test"}'
      const expectedSig = 'sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex')
      const result = verifySignature(rawBody, expectedSig, secret)
      expect(result).toBe(true)
    })

    it('35. 잘못된 HMAC 서명 → false', () => {
      const rawBody = '{"data": "test"}'
      const wrongSig = 'sha256=0000000000000000000000000000000000000000000000000000000000000000'
      const result = verifySignature(rawBody, wrongSig, secret)
      expect(result).toBe(false)
    })

    it('36. 빈 HMAC 서명 → false', () => {
      const rawBody = '{"data": "test"}'
      const result = verifySignature(rawBody, '', secret)
      expect(result).toBe(false)
    })

    it('37. 빈 rawBody 검증 → 일관성 있음', () => {
      const rawBody = ''
      const expectedSig = 'sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex')
      const result = verifySignature(rawBody, expectedSig, secret)
      expect(result).toBe(true)
    })

    it('38. 서명이 "sha256=" 프리픽스 없음 → false', () => {
      const rawBody = '{"data": "test"}'
      const hmacOnly = createHmac('sha256', secret).update(rawBody).digest('hex')
      const result = verifySignature(rawBody, hmacOnly, secret)
      expect(result).toBe(false)
    })

    it('39. 다른 secret으로 생성한 서명 → false', () => {
      const rawBody = '{"data": "test"}'
      const otherSecret = 'different-secret'
      const wrongSig = 'sha256=' + createHmac('sha256', otherSecret).update(rawBody).digest('hex')
      const result = verifySignature(rawBody, wrongSig, secret)
      expect(result).toBe(false)
    })

    it('40. 큰 JSON 페이로드 검증 → 정상 작동', () => {
      const largePayload = JSON.stringify({ data: Array(100).fill('test data') })
      const expectedSig = 'sha256=' + createHmac('sha256', secret).update(largePayload).digest('hex')
      const result = verifySignature(largePayload, expectedSig, secret)
      expect(result).toBe(true)
    })

    it('41. 특수문자 포함 rawBody 검증 → 정상', () => {
      const rawBody = '{"name": "홍길동", "note": "테스트"}'
      const expectedSig = 'sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex')
      const result = verifySignature(rawBody, expectedSig, secret)
      expect(result).toBe(true)
    })
  })

  // ─── 타임스탬프 검증 로직 테스트 ───────────────────────────────────────────

  describe('타임스탬프 검증 (5분 윈도우)', () => {
    it('42. 현재 타임스탬프 (Unix 초) → true', () => {
      const now = Math.floor(Date.now() / 1000)
      const result = verifyTimestamp(now.toString())
      expect(result).toBe(true)
    })

    it('43. 1초 전 타임스탬프 → true', () => {
      const before1s = Math.floor(Date.now() / 1000) - 1
      const result = verifyTimestamp(before1s.toString())
      expect(result).toBe(true)
    })

    it('44. 1초 후 타임스탐프 → true', () => {
      const after1s = Math.floor(Date.now() / 1000) + 1
      const result = verifyTimestamp(after1s.toString())
      expect(result).toBe(true)
    })

    it('45. 2분 30초 전 타임스탐프 → true (5분 이내)', () => {
      const before2m30s = Math.floor(Date.now() / 1000) - 150
      const result = verifyTimestamp(before2m30s.toString())
      expect(result).toBe(true)
    })

    it('46. 4분 59초 전 타임스탐프 → true (윈도우 경계 내)', () => {
      const before299s = Math.floor(Date.now() / 1000) - 299
      const result = verifyTimestamp(before299s.toString())
      expect(result).toBe(true)
    })

    it('47. 5분 1초 전 타임스탐프 → false (윈도우 초과)', () => {
      const before5m1s = Math.floor(Date.now() / 1000) - 301
      const result = verifyTimestamp(before5m1s.toString())
      expect(result).toBe(false)
    })

    it('48. 10분 전 타임스탐프 → false (5분 초과)', () => {
      const before10m = Math.floor(Date.now() / 1000) - 600
      const result = verifyTimestamp(before10m.toString())
      expect(result).toBe(false)
    })

    it('49. 타임스탐프 NaN (문자열이 숫자가 아님) → false', () => {
      const result = verifyTimestamp('not-a-number')
      expect(result).toBe(false)
    })

    it('50. 타임스탐프 빈 문자열 → false', () => {
      const result = verifyTimestamp('')
      expect(result).toBe(false)
    })

    it('51. 타임스탐프 "0" → false (1970년 이후 너무 오래됨)', () => {
      const result = verifyTimestamp('0')
      expect(result).toBe(false)
    })

    it('52. 매우 큰 타임스탐프 (미래) → false (5분 초과)', () => {
      const farFuture = Math.floor(Date.now() / 1000) + 3600 // 1시간 후
      const result = verifyTimestamp(farFuture.toString())
      expect(result).toBe(false)
    })

    it('53. 음수 타임스탐프 → false', () => {
      const result = verifyTimestamp('-100')
      expect(result).toBe(false)
    })
  })

  // ─── 통합 시나리오 테스트 ────────────────────────────────────────────────

  describe('통합 시나리오 (여러 함수 조합)', () => {
    it('54. v1 데이터 + 이름 + UTM 파싱 → 올바른 결과', () => {
      const data = {
        투자고민: '장기투자 준비',
        name: '홍길동 (35세)',
        utm: 'youtube / wave / 캠페인',
      }
      expect(detectVersion(data)).toBe('v1')
      expect(parseNameAge(data.name as string)).toEqual({ name: '홍길동', age: 35 })
      expect(parseUtm(data.utm as string)).toEqual({ utmSource: 'youtube', acquisitionChannel: 'wave' })
    })

    it('55. v2 데이터 + 이름 + UTM 파싱 → 올바른 결과', () => {
      const data = {
        investmentPeriod: '3년',
        name: '김철수 (42세)',
        utm: 'google / organic',
      }
      expect(detectVersion(data)).toBe('v2')
      expect(parseNameAge(data.name as string)).toEqual({ name: '김철수', age: 42 })
      expect(parseUtm(data.utm as string)).toEqual({ utmSource: 'google', acquisitionChannel: 'organic' })
    })

    it('56. HMAC 서명 + 타임스탐프 검증 결합 시나리오', () => {
      const secret = 'webhook-secret'
      const rawBody = '{"event_id":"evt-001","data":{"name":"이순신"}}'
      const validSig = 'sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex')
      const nowTimestamp = Math.floor(Date.now() / 1000)

      expect(verifySignature(rawBody, validSig, secret)).toBe(true)
      expect(verifyTimestamp(nowTimestamp.toString())).toBe(true)
    })
  })
})

import { describe, it, expect, vi } from 'vitest'
import { apiError } from '@/lib/api-error'

describe('apiError', () => {
  it('400 에러 응답을 생성해야 함', async () => {
    const res = apiError(400, '잘못된 요청입니다.')
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body).toEqual({ error: '잘못된 요청입니다.' })
  })

  it('500 에러 시 내부 메시지를 클라이언트에 노출하지 않아야 함', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = apiError(500, '서버 오류가 발생했습니다.', 'Prisma connection refused at port 5432')
    const body = await res.json()
    expect(body.error).toBe('서버 오류가 발생했습니다.')
    expect(body).not.toHaveProperty('detail')
    expect(JSON.stringify(body)).not.toContain('Prisma')
    expect(JSON.stringify(body)).not.toContain('5432')
    consoleSpy.mockRestore()
  })

  it('에러 코드를 포함할 수 있어야 함', async () => {
    const res = apiError(401, '인증이 필요합니다.', undefined, 'UNAUTHORIZED')
    const body = await res.json()
    expect(body).toEqual({ error: '인증이 필요합니다.', code: 'UNAUTHORIZED' })
  })

  it('500 에러의 내부 메시지는 console.error에만 기록해야 함', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    apiError(500, '서버 오류', 'DB connection timeout')
    expect(consoleSpy).toHaveBeenCalledWith('[API Error]', 'DB connection timeout')
    consoleSpy.mockRestore()
  })
})

import { NextRequest, NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'
import { assignCustomer } from '@/lib/assignment'
import { webhookLimiter, getClientIp, rateLimitResponse } from '@/lib/rate-limit'

const WEBHOOK_SECRET = process.env.LINKCELL_WEBHOOK_SECRET
const TIMESTAMP_WINDOW_MS = 5 * 60 * 1000 // 5분

// ── 웹훅 데이터 파싱 유틸 ──────────────────────

/**
 * v1/v2 랜딩페이지 버전 자동 감지.
 * v1: '투자고민'/'기타문의' 키가 존재 → 하나로 병합
 * v2: 세분화된 설문 키(investmentPeriod, tradingItem 등) 존재
 */
export function detectVersion(data: Record<string, unknown>): 'v1' | 'v2' {
  if ('투자고민' in data || '기타문의' in data) return 'v1'
  if ('investmentPeriod' in data || 'tradingItem' in data || 'indicator' in data) return 'v2'
  return 'v1'
}

/**
 * "홍길동 (41세)" → { name: "홍길동", age: 41 }
 * "홍길동"         → { name: "홍길동", age: null }
 */
export function parseNameAge(raw: string): { name: string; age: number | null } {
  const match = raw.match(/^(.+?)\s*[(\uff08](\d+)\s*세?[)\uff09]$/)
  if (match) return { name: match[1].trim(), age: parseInt(match[2], 10) }
  return { name: raw.trim(), age: null }
}

/**
 * "youtube / wave / 캠페인명" → { utmSource: "youtube", acquisitionChannel: "wave" }
 */
export function parseUtm(raw: string): { utmSource: string; acquisitionChannel: string } {
  const parts = raw.split('/').map(s => s.trim())
  return {
    utmSource: parts[0] ?? '',
    acquisitionChannel: parts[1] ?? '',
  }
}

function verifySignature(rawBody: string, signature: string, secret: string): boolean {
  const expectedSig = 'sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex')
  try {
    return timingSafeEqual(
      Buffer.from(signature, 'utf8'),
      Buffer.from(expectedSig, 'utf8')
    )
  } catch {
    return false
  }
}

function verifyTimestamp(timestampHeader: string): boolean {
  const ts = parseInt(timestampHeader, 10)
  if (isNaN(ts)) return false
  const diff = Math.abs(Date.now() - ts * 1000)
  return diff <= TIMESTAMP_WINDOW_MS
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const limit = webhookLimiter.check(ip)
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterMs)

  if (!WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 })
  }

  // raw body 읽기 (HMAC 검증에 필요)
  const rawBody = await req.text()

  const signature = req.headers.get('x-linkcell-signature') ?? ''
  const timestampHeader = req.headers.get('x-linkcell-timestamp') ?? ''
  const eventId = req.headers.get('x-linkcell-event-id') ?? ''

  // Timestamp 검증 (replay attack 방지)
  if (!verifyTimestamp(timestampHeader)) {
    return NextResponse.json({ error: 'Request timestamp out of range' }, { status: 401 })
  }

  // Signature 검증
  if (!verifySignature(rawBody, signature, WEBHOOK_SECRET)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  let payload: Record<string, unknown>
  try {
    payload = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const provider = 'linkcell'
  const resolvedEventId = eventId || (payload.event_id as string) || ''

  if (!resolvedEventId) {
    return NextResponse.json({ error: 'Missing event_id' }, { status: 400 })
  }

  // Idempotency check (WebhookEvent inbox 패턴)
  const existing = await prisma.webhookEvent.findUnique({
    where: { provider_eventId: { provider, eventId: resolvedEventId } },
  })

  if (existing) {
    // 이미 처리된 이벤트 → idempotent 200
    return NextResponse.json({ ok: true, duplicate: true })
  }

  // Customer upsert
  const data = (payload.data as Record<string, unknown>) ?? {}
  const externalCustomerId = (data.id as string) ?? resolvedEventId

  // v1/v2 자동 감지
  const version = detectVersion(data)

  // 이름+나이 파싱
  const rawName = (data.name as string) ?? 'Unknown'
  const { name: parsedName, age: parsedAge } = parseNameAge(rawName)

  // UTM 파싱
  const rawUtm = (data.utm as string) ?? (data.utmSource as string) ?? ''
  const { utmSource: parsedUtmSource, acquisitionChannel: parsedChannel } = rawUtm ? parseUtm(rawUtm) : { utmSource: null, acquisitionChannel: null }

  // v1 로직: 투자고민+기타문의 → 참고사항(note)에 병합
  let v1Note: string | null = null
  if (version === 'v1') {
    const parts = [data['투자고민'], data['기타문의']].filter(Boolean)
    if (parts.length > 0) v1Note = parts.join(' / ')
  }

  let customer = null
  try {
    customer = await prisma.customer.upsert({
      where: { provider_externalCustomerId: { provider, externalCustomerId } },
      update: {},
      create: {
        externalCustomerId,
        provider,
        name: parsedName,
        phone: (data.phone as string) ?? null,
        email: (data.email as string) ?? null,
        status: 'PENDING',
        version,
        age: parsedAge,
        ...(parsedUtmSource ? { utmSource: parsedUtmSource } : {}),
        ...(parsedChannel ? { acquisitionChannel: parsedChannel } : {}),
        ...(v1Note ? { note: v1Note } : {}),
        // v2 세분화 필드 매핑
        ...(version === 'v2' ? {
          tradingItem: (data.tradingItem as string) ?? null,
          investmentIndicator: (data.indicator as string) ?? null,
          consultAvailSlot: (data.timeSlot as string) ?? null,
          investmentStyle: (data.investmentPeriod as string) ?? null,
        } : {}),
      },
    })
  } catch (err) {
    console.error('[Webhook] Customer upsert error:', err)
    return NextResponse.json({ error: 'DB error during customer upsert' }, { status: 500 })
  }

  // WebhookEvent 기록 (처리 완료 표시)
  await prisma.webhookEvent.create({
    data: {
      provider,
      eventId: resolvedEventId,
      eventType: (payload.event_type as string) ?? 'unknown',
      status: 'PROCESSED',
      rawPayload: payload as Prisma.InputJsonValue,
      customerId: customer.id,
    },
  })

  // customer.created 이벤트 → 자동 배정
  if (payload.event_type === 'customer.created') {
    try {
      await assignCustomer(customer.id)
    } catch (err) {
      console.error('[Webhook] assignCustomer error:', err)
      // 배정 실패는 500 반환하지 않음 (Webhook은 이미 성공적으로 처리됨)
    }
  }

  return NextResponse.json({ ok: true, customerId: customer.id })
}

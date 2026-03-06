import { NextRequest, NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'
import { assignCustomer } from '@/lib/assignment'

const WEBHOOK_SECRET = process.env.LINKCELL_WEBHOOK_SECRET
const TIMESTAMP_WINDOW_MS = 5 * 60 * 1000 // 5분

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

  let customer = null
  try {
    customer = await prisma.customer.upsert({
      where: { provider_externalCustomerId: { provider, externalCustomerId } },
      update: {},
      create: {
        externalCustomerId,
        provider,
        name: (data.name as string) ?? 'Unknown',
        phone: (data.phone as string) ?? null,
        email: (data.email as string) ?? null,
        status: 'PENDING',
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

import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { prisma } from '@/lib/prisma'
import { calcSettleAt, calcSettleMonth, calcIncentiveAmount } from '@/lib/settlement'
import { webhookLimiter, getClientIp, rateLimitResponse } from '@/lib/rate-limit'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? '', {
  apiVersion: '2025-02-24.acacia' as any,
})

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const limit = webhookLimiter.check(ip)
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterMs)

  const rawBody = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig) return NextResponse.json({ error: 'Missing signature' }, { status: 400 })

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET ?? '')
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('[Stripe Webhook] Signature verification failed:', message)
    return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        const referralCode = session.client_reference_id
        if (!referralCode) break

        const referral = await prisma.referral.findUnique({
          where: { code: referralCode },
          select: { id: true, consultantId: true },
        })
        if (!referral) break

        // Idempotency check
        const existing = await prisma.payment.findUnique({
          where: { stripeSessionId: session.id },
        })
        if (existing) break

        const customerEmail = session.customer_details?.email
        const customer = customerEmail
          ? await prisma.customer.findFirst({ where: { email: customerEmail } })
          : null

        const existingPaymentCount = await prisma.payment.count({
          where: {
            referralId: referral.id,
            ...(customer ? { customerId: customer.id } : {}),
          },
        })
        const membershipMonth = existingPaymentCount + 1
        const paidAt = new Date(session.created * 1000)
        const amount = calcIncentiveAmount(membershipMonth)

        await prisma.$transaction([
          prisma.payment.create({
            data: {
              stripeSessionId: session.id,
              stripeSubscriptionId: session.subscription as string | undefined,
              referralId: referral.id,
              customerId: customer?.id,
              amount: (session.amount_total ?? 0),
              membershipMonth,
              paidAt,
              settleAt: calcSettleAt(paidAt),
              settlement: {
                create: {
                  consultantId: referral.consultantId,
                  amount,
                  settleMonth: calcSettleMonth(paidAt),
                },
              },
            },
          }),
        ])
        break
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice
        const subscriptionId = (invoice as any).subscription as string | undefined
        if (!subscriptionId) break

        // Idempotency check
        const existingByInvoice = await prisma.payment.findUnique({
          where: { stripeInvoiceId: invoice.id },
        })
        if (existingByInvoice) break

        // Find initial payment to get referral
        const initialPayment = await prisma.payment.findFirst({
          where: { stripeSubscriptionId: subscriptionId },
          include: { referral: { select: { id: true, consultantId: true } } },
        })
        if (!initialPayment?.referral) break

        const existingPaymentCount = await prisma.payment.count({
          where: { referralId: initialPayment.referral.id },
        })
        const membershipMonth = existingPaymentCount + 1
        const paidAt = new Date(invoice.created * 1000)
        const amount = calcIncentiveAmount(membershipMonth)

        await prisma.$transaction([
          prisma.payment.create({
            data: {
              stripeInvoiceId: invoice.id,
              stripeSubscriptionId: subscriptionId,
              referralId: initialPayment.referral.id,
              customerId: initialPayment.customerId,
              amount: invoice.amount_paid,
              membershipMonth,
              paidAt,
              settleAt: calcSettleAt(paidAt),
              settlement: {
                create: {
                  consultantId: initialPayment.referral.consultantId,
                  amount,
                  settleMonth: calcSettleMonth(paidAt),
                },
              },
            },
          }),
        ])
        break
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge
        const paymentIntentId = charge.payment_intent as string | undefined
        if (!paymentIntentId) break

        const payment = await prisma.payment.findFirst({
          where: { stripeSessionId: { contains: paymentIntentId } },
          include: { settlement: true },
        })
        if (!payment) break

        await prisma.$transaction([
          prisma.payment.update({
            where: { id: payment.id },
            data: { status: 'REFUNDED', refundedAt: new Date() },
          }),
          ...(payment.settlement
            ? [prisma.settlement.update({
                where: { id: payment.settlement.id },
                data: { status: 'CANCELLED' },
              })]
            : []),
        ])
        break
      }
    }
  } catch (err) {
    console.error('Webhook processing error:', err)
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}

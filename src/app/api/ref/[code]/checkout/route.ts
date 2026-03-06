import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? '', {
  apiVersion: '2025-02-24.acacia' as any,
})

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params

  const referral = await prisma.referral.findUnique({ where: { code } })
  if (!referral) return NextResponse.json({ error: 'Invalid referral code' }, { status: 404 })

  const priceId = process.env.STRIPE_PRICE_ID
  if (!priceId || priceId === 'price_test_placeholder') {
    return NextResponse.json({ error: 'Stripe price not configured' }, { status: 500 })
  }

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    line_items: [{ price: priceId, quantity: 1 }],
    client_reference_id: code,
    success_url: `${baseUrl}/payment/success`,
    cancel_url: `${baseUrl}/ref/${code}`,
  })

  return NextResponse.json({ url: session.url })
}

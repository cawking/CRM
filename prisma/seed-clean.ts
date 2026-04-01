/**
 * 테스트 데이터 정리 + 재생성 스크립트
 *
 * - 기존 테스트 조교/고객 정리
 * - 조교 12명 (3글자 이름, 동명이인 없음)
 * - 고객 50명 (3글자 이름, 동명이인 없음)
 * - 고객 90%를 조교에 배정
 * - 정산 데이터 생성
 */

import { config } from 'dotenv'
import { resolve } from 'path'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Client } from 'pg'
import bcrypt from 'bcryptjs'

config({ path: resolve(__dirname, '../.env.local') })

const client = new Client({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(client)
const prisma = new PrismaClient({ adapter })

// ─── 조교 12명 (3글자, 동명이인 없음) ─────────────────
const CONSULTANTS = [
  { name: '김서연', email: 'kim.sy@crm.local', phone: '010-1111-0001' },
  { name: '이준호', email: 'lee.jh@crm.local', phone: '010-1111-0002' },
  { name: '박하윤', email: 'park.hy@crm.local', phone: '010-1111-0003' },
  { name: '정민재', email: 'jung.mj@crm.local', phone: '010-1111-0004' },
  { name: '최예린', email: 'choi.yr@crm.local', phone: '010-1111-0005' },
  { name: '강도현', email: 'kang.dh@crm.local', phone: '010-1111-0006' },
  { name: '조은비', email: 'cho.eb@crm.local', phone: '010-1111-0007' },
  { name: '윤태우', email: 'yoon.tw@crm.local', phone: '010-1111-0008' },
  { name: '한지수', email: 'han.js@crm.local', phone: '010-1111-0009' },
  { name: '오서현', email: 'oh.sh@crm.local', phone: '010-1111-0010' },
  { name: '임채원', email: 'lim.cw@crm.local', phone: '010-1111-0011' },
  { name: '송유진', email: 'song.yj@crm.local', phone: '010-1111-0012' },
]

// ─── 고객 50명 (3글자, 동명이인 없음) ──────────────────
const CUSTOMERS = [
  '백수민', '구지훈', '남현서', '방예솔', '변주현',
  '석민영', '설진우', '소윤하', '신태양', '심가은',
  '안도윤', '양서준', '엄채영', '여준서', '염수빈',
  '옥진아', '우성민', '유다현', '은태인', '장하린',
  '전보라', '제민혁', '주세진', '진예나', '차유정',
  '천시우', '추다은', '탁승현', '편서율', '표민하',
  '하윤재', '허도경', '형지안', '홍래원', '황예담',
  '곽수연', '길태성', '노하경', '두민우', '라온유',
  '마서영', '문준하', '배가연', '봉지호', '사예린',
  '서동우', '위채린', '원준혁', '감소율', '계하준',
]

const BANKS = ['국민은행', '신한은행', '하나은행', '우리은행', '농협', '카카오뱅크', '토스뱅크']
const STATUSES: Array<'PENDING' | 'ACTIVE' | 'CLOSED'> = ['PENDING', 'ACTIVE', 'CLOSED']
const CALL_STATUSES = ['성공(3분 이상)', '부재', '거절', '재통화', null]

async function main() {
  console.log('🧹 기존 테스트 데이터 정리...')

  // append-only 트리거 비활성화 (PascalCase 테이블명)
  await client.query('ALTER TABLE "ConsultationLog" DISABLE TRIGGER ALL')
  await client.query('ALTER TABLE "AuditLog" DISABLE TRIGGER ALL')

  // 관련 데이터 순서대로 삭제 (FK 제약 순서)
  await prisma.settlement.deleteMany({})
  await prisma.payment.deleteMany({})
  await prisma.consultationLog.deleteMany({})
  await prisma.auditLog.deleteMany({})
  await prisma.assignment.deleteMany({})
  await prisma.customer.deleteMany({})
  await prisma.referral.deleteMany({})
  // admin 계정은 유지, CONSULTANT만 삭제
  await prisma.session.deleteMany({ where: { user: { role: 'CONSULTANT' } } })
  await prisma.account.deleteMany({ where: { user: { role: 'CONSULTANT' } } })
  await prisma.user.deleteMany({ where: { role: 'CONSULTANT' } })

  // 트리거 복원
  await client.query('ALTER TABLE "ConsultationLog" ENABLE TRIGGER ALL')
  await client.query('ALTER TABLE "AuditLog" ENABLE TRIGGER ALL')

  console.log('✅ 정리 완료')

  // ─── 조교 생성 ──────────────────────────────────
  const password = await bcrypt.hash('Test1234!', 12)
  const consultantIds: string[] = []

  for (const c of CONSULTANTS) {
    const user = await prisma.user.create({
      data: {
        email: c.email,
        name: c.name,
        password,
        phone: c.phone,
        bankName: BANKS[Math.floor(Math.random() * BANKS.length)],
        bankAccount: `${1000000000 + Math.floor(Math.random() * 9000000000)}`,
        role: 'CONSULTANT',
        isActive: true,
        isAssignable: true,
        mustChangePassword: false,
      },
    })
    consultantIds.push(user.id)
    console.log(`  👤 조교 생성: ${c.name} (${user.id.substring(0, 8)})`)
  }

  console.log(`✅ 조교 ${consultantIds.length}명 생성 완료`)

  // ─── 고객 생성 + 90% 배정 ───────────────────────
  const customerIds: string[] = []
  const assignCount = Math.floor(CUSTOMERS.length * 0.9) // 45명 배정

  for (let i = 0; i < CUSTOMERS.length; i++) {
    const name = CUSTOMERS[i]
    const status = STATUSES[Math.floor(Math.random() * STATUSES.length)]
    const customer = await prisma.customer.create({
      data: {
        externalCustomerId: `ext-${i + 1}`,
        provider: 'manual',
        name,
        phone: `010-${String(2000 + i).padStart(4, '0')}-${String(1000 + i).padStart(4, '0')}`,
        email: `${name.toLowerCase().replace(/\s/g, '')}@test.com`,
        status: i < assignCount ? status : 'UNASSIGNED',
        callStatus: CALL_STATUSES[Math.floor(Math.random() * CALL_STATUSES.length)],
        seminarPaid: Math.random() > 0.5,
        seminarDate: Math.random() > 0.6 ? new Date(2026, 3, Math.floor(Math.random() * 28) + 1) : null,
        version: Math.random() > 0.5 ? 'V2' : 'V1',
        age: 25 + Math.floor(Math.random() * 30),
        seed: ['A(3천 이상)', 'B(1천 이상)', 'C(1천 이하)'][Math.floor(Math.random() * 3)],
      },
    })
    customerIds.push(customer.id)

    // 90% 배정
    if (i < assignCount) {
      const consultantIdx = i % consultantIds.length
      await prisma.assignment.create({
        data: {
          customerId: customer.id,
          consultantId: consultantIds[consultantIdx],
          reason: 'ROUND_ROBIN',
        },
      })
    }
  }

  console.log(`✅ 고객 ${customerIds.length}명 생성, ${assignCount}명 배정 완료`)

  // ─── 정산 데이터 생성 ───────────────────────────
  const settleMonths = ['2026-01', '2026-02', '2026-03']
  const settlementStatuses: Array<'PENDING' | 'CONFIRMED' | 'PAID'> = ['PENDING', 'CONFIRMED', 'PAID']
  let paymentCount = 0

  for (let ci = 0; ci < Math.min(8, consultantIds.length); ci++) {
    const numPayments = 1 + Math.floor(Math.random() * 3) // 1~3건
    for (let p = 0; p < numPayments; p++) {
      const custIdx = (ci * 4 + p) % assignCount
      const month = settleMonths[Math.floor(Math.random() * settleMonths.length)]
      const amount = [15000, 30000, 50000][Math.floor(Math.random() * 3)]

      const payment = await prisma.payment.create({
        data: {
          customerId: customerIds[custIdx],
          stripePaymentId: `pi_test_${ci}_${p}_${Date.now()}`,
          amount,
          membershipMonth: p + 1,
          paidAt: new Date(2026, parseInt(month.split('-')[1]) - 1, 15),
          status: 'CONFIRMED',
          settleAt: new Date(2026, parseInt(month.split('-')[1]) + 1, 1),
        },
      })

      await prisma.settlement.create({
        data: {
          consultantId: consultantIds[ci],
          paymentId: payment.id,
          amount,
          status: settlementStatuses[Math.floor(Math.random() * settlementStatuses.length)],
          settleMonth: month,
        },
      })
      paymentCount++
    }
  }

  console.log(`✅ 정산 ${paymentCount}건 생성 완료`)

  // ─── 감사로그 몇 건 생성 ────────────────────────
  const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } })
  if (admin) {
    for (let i = 0; i < 10; i++) {
      await prisma.auditLog.create({
        data: {
          action: ['CUSTOMER_CREATED', 'CUSTOMER_UPDATED', 'CUSTOMER_ASSIGNED'][Math.floor(Math.random() * 3)] as any,
          targetType: 'customer',
          targetId: customerIds[i % customerIds.length],
          actorId: admin.id,
          meta: { name: CUSTOMERS[i], source: 'manual' },
        },
      })
    }
    console.log('✅ 감사로그 10건 생성 완료')
  }

  console.log('\n🎉 테스트 데이터 초기화 완료!')
  console.log(`   조교: ${CONSULTANTS.length}명`)
  console.log(`   고객: ${CUSTOMERS.length}명 (배정: ${assignCount}명)`)
  console.log(`   정산: ${paymentCount}건`)
}

main()
  .catch((e) => {
    console.error('❌ 오류:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    await client.end()
  })

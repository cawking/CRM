import { config } from 'dotenv'
import { resolve } from 'path'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Client } from 'pg'
import bcrypt from 'bcryptjs'

// Load .env.local
config({ path: resolve(__dirname, '.env.local') })

const client = new Client({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/crm_dev?schema=public',
})

const adapter = new PrismaPg(client)
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log('🧪 테스트 데이터 설정 시작...')

  // 1. 조교 계정 생성
  const consultants = []

  // 조교1: 초기 비밀번호 사용
  const consultant1 = await prisma.user.upsert({
    where: { email: 'consultant1@test.com' },
    update: {},
    create: {
      email: 'consultant1@test.com',
      name: '테스트조교1',
      password: await bcrypt.hash('whry1234!', 12),
      role: 'CONSULTANT',
      isActive: true,
      isAssignable: true,
      mustChangePassword: true,
    },
  })
  consultants.push(consultant1)
  console.log('✅ 조교1 생성:', consultant1.email)

  // 조교2: 변경된 비밀번호
  const consultant2 = await prisma.user.upsert({
    where: { email: 'consultant2@test.com' },
    update: {},
    create: {
      email: 'consultant2@test.com',
      name: '테스트조교2',
      password: await bcrypt.hash('Test5678!', 12),
      role: 'CONSULTANT',
      isActive: true,
      isAssignable: true,
      mustChangePassword: false,
    },
  })
  consultants.push(consultant2)
  console.log('✅ 조교2 생성:', consultant2.email)

  // 2. 테스트 고객 데이터 생성
  const customers = [
    // 신규 고객 (세미나 미결제) - 3명
    {
      name: '신규고객1',
      phone: '010-1111-1111',
      email: 'new1@test.com',
      seminarPaid: false,
      status: 'PENDING',
      version: 'v1.0',
      callStatus: null,
    },
    {
      name: '신규고객2',
      phone: '010-2222-2222',
      email: 'new2@test.com',
      seminarPaid: false,
      status: 'PENDING',
      version: 'v1.0',
      callStatus: '부재',
    },
    {
      name: '신규고객3',
      phone: '010-3333-3333',
      email: 'new3@test.com',
      seminarPaid: false,
      status: 'PENDING',
      version: 'v2.0',
      callStatus: '거절',
    },
    // 세미나 결제 완료 - 3명
    {
      name: '결제고객1',
      phone: '010-4444-4444',
      email: 'paid1@test.com',
      seminarPaid: true,
      status: 'ACTIVE',
      version: 'v1.0',
      membershipStatus: 'FIRST_PAYMENT',
      callStatus: '성공(3분 이상)',
      seminarDate: new Date('2024-12-20'),
      exchangeEmail: 'paid1@exchange.com',
      discordNickname: 'paid1#1234',
      cafeNickname: '결제고객1',
    },
    {
      name: '결제고객2',
      phone: '010-5555-5555',
      email: 'paid2@test.com',
      seminarPaid: true,
      status: 'ACTIVE',
      version: 'v2.0',
      membershipStatus: 'FIRST_PAYMENT',
      callStatus: '재통화',
      attendanceConfirmed: true,
    },
    {
      name: '결제고객3',
      phone: '010-6666-6666',
      email: 'paid3@test.com',
      seminarPaid: true,
      status: 'ACTIVE',
      version: 'v1.0',
      membershipStatus: 'FIRST_PAYMENT',
      callStatus: '세미나결제',
      seminarDate: new Date('2024-12-25'),
    },
    // 멤버십 활성 - 2명
    {
      name: '멤버십고객1',
      phone: '010-7777-7777',
      email: 'member1@test.com',
      seminarPaid: true,
      status: 'ACTIVE',
      version: 'v2.0',
      membershipStatus: 'ACTIVE',
      membershipStartDate: new Date('2024-01-01'),
      membershipExpireDate: new Date('2025-01-01'),
      callStatus: '성공(3분 이상)',
      exchangeJoined: 'YES',
      depositStatus: 'YES',
      lectureAccess: '2주차 완료',
      alumniJoined: 'YES',
      clubAssigned: 'YES',
      discordAuthorized: 'YES',
      cafeUpgraded: 'YES',
    },
    {
      name: '멤버십고객2',
      phone: '010-8888-8888',
      email: 'member2@test.com',
      seminarPaid: true,
      status: 'ACTIVE',
      version: 'v2.0',
      membershipStatus: 'ACTIVE',
      membershipStartDate: new Date('2024-02-01'),
      membershipExpireDate: new Date('2025-02-01'),
      callStatus: '성공(3분 이상)',
      exchangeJoined: 'YES',
      depositStatus: 'YES',
      lectureAccess: '1주차',
    },
    // 멤버십 만료 - 2명
    {
      name: '만료고객1',
      phone: '010-9999-9999',
      email: 'expired1@test.com',
      seminarPaid: true,
      status: 'CLOSED',
      version: 'v1.0',
      membershipStatus: 'EXPIRED',
      membershipStartDate: new Date('2023-01-01'),
      membershipExpireDate: new Date('2024-01-01'),
      callStatus: '성공(3분 이상)',
    },
    {
      name: '만료고객2',
      phone: '010-0000-0000',
      email: 'expired2@test.com',
      seminarPaid: true,
      status: 'CLOSED',
      version: 'v1.0',
      membershipStatus: 'EXPIRED',
      membershipStartDate: new Date('2023-06-01'),
      membershipExpireDate: new Date('2024-06-01'),
      callStatus: 'DCA/결번',
    },
  ]

  // 고객 생성 및 조교 배정
  for (let i = 0; i < customers.length; i++) {
    const customerData = customers[i]
    const customer = await prisma.customer.create({
      data: {
        ...customerData,
        externalCustomerId: `TEST_${Date.now()}_${i}`,
        provider: 'test',
      } as any,
    })
    console.log(`✅ 고객 생성: ${customer.name} (${customer.phone})`)

    // 조교 배정 (번갈아가며)
    const consultant = consultants[i % 2]
    await prisma.assignment.create({
      data: {
        customerId: customer.id,
        consultantId: consultant.id,
        reason: 'ROUND_ROBIN',
        assignedByUserId: 'cmmvzh0md0000we8zupp0h45x', // admin ID
      },
    })
    console.log(`  └─ ${consultant.name}에게 배정`)
  }

  // 3. 추가 테스트 데이터 - 복잡한 케이스
  const complexCustomer = await prisma.customer.create({
    data: {
      externalCustomerId: `TEST_COMPLEX_${Date.now()}`,
      provider: 'test',
      name: '복합테스트고객',
      phone: '010-1234-5678',
      email: 'complex@test.com',
      version: 'v2.0',
      seminarPaid: true,
      status: 'ACTIVE',
      membershipStatus: 'ACTIVE',

      // 상담 정보
      callStatus: '성공(3분 이상)',
      seminarDate: new Date('2024-12-30'),
      attendanceConfirmed: true,
      consultAvailDate: '평일',
      consultAvailTime: '오전 10~12시',
      consultAvailSlot: '화요일 오전이 가장 좋습니다',
      age: 35,
      note: 'V1에서 이관된 고객, 초기 문의사항 있음',

      // 트레이딩 정보 (복수 선택)
      tradingItem: '국내주식,해외주식,암호화폐',
      investmentStyle: '공격투자형,데이트레이더',
      investmentIndicator: '엘리어트파동,RSI,MACD,기타:피보나치',
      seed: 'A(3천 이상)',
      futuresExperience: '있음',
      investPeriod: '3년~5년',
      currentConcern: '손절 타이밍 판단이 어려움',

      // 준비사항
      exchangeEmail: 'complex@binance.com',
      exchangeJoined: 'YES',
      depositStatus: 'YES',
      lectureAccess: '2주차 완료',
      alumniJoined: 'YES',
      discordNickname: 'ComplexUser#9999',
      discordAuthorized: 'YES',
      cafeNickname: '복합테스트',
      cafeUpgraded: 'YES',
      linkcellId: 'complex123',
      clubAssigned: 'YES',

      // 특이사항
      adminMemo: '관리자 메모: VIP 고객, 특별 관리 필요',
      suggestion: '조교 건의: 심화 교육 과정 추가 개설 요청',
      consultMemo: '2024-11-15: 첫 상담 진행, 투자 목표 설정\n2024-11-20: 기본 전략 교육 완료',

      // 비고
      utmSource: 'google_ads',
      acquisitionChannel: '유튜브 광고',
      marketingConsent: 'Y',
      termsConsent: 'Y',
      privacyConsent: 'Y',
      remarks: '특별 관리 대상',

      // 날짜
      membershipStartDate: new Date('2024-11-01'),
      membershipExpireDate: new Date('2025-11-01'),
    },
  })
  console.log(`✅ 복합 테스트 고객 생성: ${complexCustomer.name}`)

  // 복합 고객 조교 배정
  await prisma.assignment.create({
    data: {
      customerId: complexCustomer.id,
      consultantId: consultant1.id,
      reason: 'MANUAL_OVERRIDE',
      assignedByUserId: 'cmmvzh0md0000we8zupp0h45x',
    },
  })

  console.log('\n✨ 테스트 데이터 설정 완료!')
  console.log('================================')
  console.log('📧 테스트 계정:')
  console.log('  관리자: admin@admin / Admin1234!')
  console.log('  조교1: consultant1@test.com / whry1234! (초기)')
  console.log('  조교2: consultant2@test.com / Test5678!')
  console.log('================================')
}

main()
  .catch((e) => {
    console.error('❌ 오류 발생:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    await client.end()
  })
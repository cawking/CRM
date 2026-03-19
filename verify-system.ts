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

async function verifySystem() {
  console.log('🔍 CRM 시스템 검증 시작...\n')

  const results = {
    accounts: { pass: 0, fail: 0 },
    customers: { pass: 0, fail: 0 },
    assignments: { pass: 0, fail: 0 },
    permissions: { pass: 0, fail: 0 },
  }

  // 1. 계정 검증
  console.log('📌 1. 계정 검증')
  console.log('=' .repeat(50))

  // 관리자 계정 확인
  const admin = await prisma.user.findUnique({
    where: { email: 'admin@admin' }
  })
  if (admin && admin.role === 'ADMIN') {
    console.log('✅ 관리자 계정 존재: admin@admin')
    results.accounts.pass++
  } else {
    console.log('❌ 관리자 계정 없음')
    results.accounts.fail++
  }

  // 조교1 확인 (초기 비밀번호)
  const consultant1 = await prisma.user.findUnique({
    where: { email: 'consultant1@test.com' }
  })
  if (consultant1) {
    const passwordMatch = await bcrypt.compare('whry1234!', consultant1.password)
    if (passwordMatch && consultant1.mustChangePassword) {
      console.log('✅ 조교1 계정: 초기 비밀번호 상태 확인')
      results.accounts.pass++
    } else {
      console.log('❌ 조교1 계정: 비밀번호 또는 상태 불일치')
      results.accounts.fail++
    }
  } else {
    console.log('❌ 조교1 계정 없음')
    results.accounts.fail++
  }

  // 조교2 확인 (변경된 비밀번호)
  const consultant2 = await prisma.user.findUnique({
    where: { email: 'consultant2@test.com' }
  })
  if (consultant2) {
    const passwordMatch = await bcrypt.compare('Test5678!', consultant2.password)
    if (passwordMatch && !consultant2.mustChangePassword) {
      console.log('✅ 조교2 계정: 비밀번호 변경 완료 상태')
      results.accounts.pass++
    } else {
      console.log('❌ 조교2 계정: 비밀번호 또는 상태 불일치')
      results.accounts.fail++
    }
  } else {
    console.log('❌ 조교2 계정 없음')
    results.accounts.fail++
  }

  // 2. 고객 데이터 검증
  console.log('\n📌 2. 고객 데이터 검증')
  console.log('=' .repeat(50))

  const customers = await prisma.customer.findMany({
    where: { provider: 'test' },
    include: {
      assignments: {
        include: {
          consultant: true
        }
      }
    }
  })

  console.log(`총 테스트 고객 수: ${customers.length}명`)

  // 고객 상태별 분류
  const customersByStatus = {
    PENDING: customers.filter(c => c.status === 'PENDING' && !c.seminarPaid),
    PAID: customers.filter(c => c.seminarPaid && c.membershipStatus === 'FIRST_PAYMENT'),
    ACTIVE_MEMBER: customers.filter(c => c.membershipStatus === 'ACTIVE'),
    EXPIRED: customers.filter(c => c.membershipStatus === 'EXPIRED'),
  }

  console.log(`  - 신규 고객 (미결제): ${customersByStatus.PENDING.length}명`)
  console.log(`  - 세미나 결제: ${customersByStatus.PAID.length}명`)
  console.log(`  - 활성 멤버십: ${customersByStatus.ACTIVE_MEMBER.length}명`)
  console.log(`  - 만료 멤버십: ${customersByStatus.EXPIRED.length}명`)

  if (customersByStatus.PENDING.length === 3) {
    console.log('✅ 신규 고객 데이터 정상')
    results.customers.pass++
  } else {
    console.log('❌ 신규 고객 수 불일치')
    results.customers.fail++
  }

  // 3. 조교 배정 검증
  console.log('\n📌 3. 조교 배정 검증')
  console.log('=' .repeat(50))

  const assignmentsByConsultant = {
    consultant1: customers.filter(c =>
      c.assignments.some(a => a.consultant.email === 'consultant1@test.com')
    ),
    consultant2: customers.filter(c =>
      c.assignments.some(a => a.consultant.email === 'consultant2@test.com')
    ),
  }

  console.log(`조교1 담당 고객: ${assignmentsByConsultant.consultant1.length}명`)
  console.log(`조교2 담당 고객: ${assignmentsByConsultant.consultant2.length}명`)

  if (assignmentsByConsultant.consultant1.length > 0 &&
      assignmentsByConsultant.consultant2.length > 0) {
    console.log('✅ 조교 배정 정상')
    results.assignments.pass++
  } else {
    console.log('❌ 조교 배정 오류')
    results.assignments.fail++
  }

  // 4. 복잡한 테스트 고객 확인
  console.log('\n📌 4. 복잡한 테스트 고객 검증')
  console.log('=' .repeat(50))

  const complexCustomer = await prisma.customer.findFirst({
    where: {
      name: '복합테스트고객',
      provider: 'test'
    }
  })

  if (complexCustomer) {
    console.log('✅ 복합 테스트 고객 존재')

    // 필드 검증
    const fieldsToCheck = [
      'tradingItem',
      'investmentStyle',
      'investmentIndicator',
      'exchangeEmail',
      'discordNickname',
      'cafeNickname',
    ]

    for (const field of fieldsToCheck) {
      if (complexCustomer[field]) {
        console.log(`  ✅ ${field}: ${complexCustomer[field].substring(0, 30)}...`)
      } else {
        console.log(`  ❌ ${field}: 없음`)
      }
    }
    results.customers.pass++
  } else {
    console.log('❌ 복합 테스트 고객 없음')
    results.customers.fail++
  }

  // 5. 최종 결과 요약
  console.log('\n' + '='.repeat(60))
  console.log('📊 검증 결과 요약')
  console.log('='.repeat(60))

  const categories = [
    { name: '계정', results: results.accounts },
    { name: '고객', results: results.customers },
    { name: '배정', results: results.assignments },
  ]

  let totalPass = 0
  let totalFail = 0

  for (const category of categories) {
    totalPass += category.results.pass
    totalFail += category.results.fail
    const passRate = (category.results.pass / (category.results.pass + category.results.fail) * 100).toFixed(0)
    console.log(`${category.name}: ${category.results.pass}개 통과, ${category.results.fail}개 실패 (${passRate}%)`)
  }

  console.log('-'.repeat(60))
  console.log(`전체: ${totalPass}개 통과, ${totalFail}개 실패`)

  const overallRate = (totalPass / (totalPass + totalFail) * 100).toFixed(0)
  if (overallRate === '100') {
    console.log(`\n🎉 시스템 검증 완료! (성공률: ${overallRate}%)`)
  } else {
    console.log(`\n⚠️  일부 검증 실패 (성공률: ${overallRate}%)`)
  }

  return { totalPass, totalFail }
}

async function main() {
  try {
    const result = await verifySystem()
    process.exit(result.totalFail > 0 ? 1 : 0)
  } catch (error) {
    console.error('❌ 검증 중 오류 발생:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
    await client.end()
  }
}

main()
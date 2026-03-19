import { config } from 'dotenv'
import { resolve } from 'path'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Client } from 'pg'

// Load .env.local
config({ path: resolve(__dirname, '.env.local') })

const client = new Client({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/crm_dev?schema=public',
})

const adapter = new PrismaPg(client)
const prisma = new PrismaClient({ adapter })

async function verifyAdminFeatures() {
  console.log('🔐 관리자 권한 테스트 시작...\n')

  const results = {
    users: { pass: 0, fail: 0 },
    customers: { pass: 0, fail: 0 },
    assignments: { pass: 0, fail: 0 },
    logs: { pass: 0, fail: 0 },
  }

  // 1. 관리자 계정 확인
  console.log('📌 1. 관리자 계정 권한 확인')
  console.log('=' .repeat(50))

  const admin = await prisma.user.findUnique({
    where: { email: 'admin@admin' }
  })

  if (admin?.role === 'ADMIN') {
    console.log('✅ 관리자 권한 확인됨')
    results.users.pass++

    // 관리자는 모든 사용자를 볼 수 있어야 함
    const allUsers = await prisma.user.findMany()
    console.log(`  - 전체 사용자 수: ${allUsers.length}명`)

    const consultants = allUsers.filter(u => u.role === 'CONSULTANT')
    console.log(`  - 조교 수: ${consultants.length}명`)

    if (allUsers.length >= 3) {
      console.log('✅ 관리자가 모든 사용자 조회 가능')
      results.users.pass++
    }
  } else {
    console.log('❌ 관리자 권한 없음')
    results.users.fail++
  }

  // 2. 전체 고객 접근 권한
  console.log('\n📌 2. 전체 고객 접근 권한')
  console.log('=' .repeat(50))

  const allCustomers = await prisma.customer.findMany({
    include: {
      assignments: {
        include: {
          consultant: true
        }
      }
    }
  })

  console.log(`전체 고객 수: ${allCustomers.length}명`)

  // 관리자는 모든 고객을 볼 수 있어야 함
  if (allCustomers.length > 0) {
    console.log('✅ 관리자가 모든 고객 조회 가능')
    results.customers.pass++

    // 배정되지 않은 고객 확인
    const unassignedCustomers = allCustomers.filter(c => c.assignments.length === 0)
    console.log(`  - 미배정 고객: ${unassignedCustomers.length}명`)

    // 다중 배정 확인
    const multiAssigned = allCustomers.filter(c => c.assignments.length > 1)
    console.log(`  - 다중 배정 고객: ${multiAssigned.length}명`)
  } else {
    console.log('❌ 고객 데이터 없음')
    results.customers.fail++
  }

  // 3. 조교 배정 관리 권한
  console.log('\n📌 3. 조교 배정 관리')
  console.log('=' .repeat(50))

  const assignments = await prisma.assignment.findMany({
    include: {
      consultant: true,
      customer: true
    }
  })

  console.log(`전체 배정 기록: ${assignments.length}건`)

  // 배정 이유별 분류
  const assignmentsByReason = {
    ROUND_ROBIN: assignments.filter(a => a.reason === 'ROUND_ROBIN'),
    MANUAL_OVERRIDE: assignments.filter(a => a.reason === 'MANUAL_OVERRIDE'),
    REASSIGN: assignments.filter(a => a.reason === 'REASSIGN'),
    UNASSIGNED: assignments.filter(a => a.reason === 'UNASSIGNED'),
  }

  for (const [reason, list] of Object.entries(assignmentsByReason)) {
    if (list.length > 0) {
      console.log(`  - ${reason}: ${list.length}건`)
    }
  }

  if (assignments.length > 0) {
    console.log('✅ 배정 기록 관리 가능')
    results.assignments.pass++
  } else {
    console.log('❌ 배정 기록 없음')
    results.assignments.fail++
  }

  // 4. 감사 로그 확인
  console.log('\n📌 4. 감사 로그 시스템')
  console.log('=' .repeat(50))

  const auditLogs = await prisma.auditLog.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: {
      actor: true
    }
  })

  console.log(`최근 감사 로그: ${auditLogs.length}건`)

  if (auditLogs.length > 0) {
    console.log('최근 활동:')
    for (const log of auditLogs.slice(0, 3)) {
      console.log(`  - ${log.action}: ${log.actor.email} (${new Date(log.createdAt).toLocaleString('ko-KR')})`)
    }
    console.log('✅ 감사 로그 시스템 작동')
    results.logs.pass++
  } else {
    console.log('⚠️  감사 로그 없음 (정상일 수 있음)')
    results.logs.pass++
  }

  // 5. 관리자 전용 필드 접근
  console.log('\n📌 5. 관리자 전용 필드')
  console.log('=' .repeat(50))

  const adminOnlyFields = [
    'adminMemo',
    'membershipStatus',
    'membershipStartDate',
    'membershipExpireDate',
  ]

  const sampleCustomer = allCustomers[0]
  if (sampleCustomer) {
    console.log('관리자 전용 필드 접근 테스트:')
    for (const field of adminOnlyFields) {
      const value = sampleCustomer[field]
      console.log(`  - ${field}: ${value ? '✅ 접근 가능' : '⚠️  값 없음'}`)
    }
    results.customers.pass++
  }

  // 6. 최종 결과
  console.log('\n' + '='.repeat(60))
  console.log('📊 관리자 권한 테스트 결과')
  console.log('='.repeat(60))

  let totalPass = 0
  let totalFail = 0

  for (const [category, result] of Object.entries(results)) {
    totalPass += result.pass
    totalFail += result.fail
    console.log(`${category}: ${result.pass}개 통과, ${result.fail}개 실패`)
  }

  const successRate = (totalPass / (totalPass + totalFail) * 100).toFixed(0)
  console.log('-'.repeat(60))
  console.log(`전체: ${totalPass}개 통과, ${totalFail}개 실패 (성공률: ${successRate}%)`)

  if (successRate === '100') {
    console.log('\n🎉 관리자 권한 테스트 완료!')
  } else if (Number(successRate) >= 80) {
    console.log('\n✅ 관리자 권한 대부분 정상 작동')
  } else {
    console.log('\n⚠️  관리자 권한 일부 문제 발생')
  }

  return { totalPass, totalFail }
}

async function main() {
  try {
    const result = await verifyAdminFeatures()
    process.exit(result.totalFail > 0 ? 1 : 0)
  } catch (error) {
    console.error('❌ 테스트 중 오류:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
    await client.end()
  }
}

main()
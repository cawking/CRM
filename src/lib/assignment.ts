import { prisma } from '@/lib/prisma'

/**
 * assignCustomer: 고객에게 조교를 자동 배정한다.
 *
 * 반환:
 * - Assignment 객체: 배정 성공
 * - null: 배정 불가 (UNASSIGNED 처리를 함수 내부에서 완료)
 * - throw Error: DB 오류 등 예상치 못한 에러
 *
 * UNASSIGNED 처리:
 * - Customer.status = UNASSIGNED
 * - system ConsultationLog 자동 생성 (source: SYSTEM) — ADMIN 유저가 없으면 log 생략
 */
export async function assignCustomer(customerId: string) {
  return prisma.$transaction(async (tx) => {
    // 1단계: 담당 고객 수 집계 (잠금 없이) — load balancing 기반 상위 5명
    const loadStats: Array<{ id: string; load: number }> = await tx.$queryRaw`
      SELECT u.id, COUNT(a.id)::int as load
      FROM "User" u
      LEFT JOIN "Assignment" a ON a."consultantId" = u.id AND a."activeTo" IS NULL
      WHERE u."isActive" = true AND u."isAssignable" = true
      GROUP BY u.id
      ORDER BY load ASC
      LIMIT 5
    `

    if (!loadStats[0]) {
      // 배정 가능한 조교 없음 → UNASSIGNED
      await tx.customer.update({
        where: { id: customerId },
        data: { status: 'UNASSIGNED' },
      })

      // ADMIN 유저 찾기 (없으면 system log 생략)
      const adminUser = await tx.user.findFirst({
        where: { role: 'ADMIN' },
        select: { id: true },
      })

      if (adminUser) {
        await tx.consultationLog.create({
          data: {
            customerId,
            authorId: adminUser.id,
            content: '배정 가능한 조교가 없어 UNASSIGNED 상태로 전환되었습니다.',
            source: 'SYSTEM',
          },
        })
      }

      return null
    }

    // 2단계: 최소 부하 조교 단일 행 잠금 (FOR UPDATE SKIP LOCKED)
    const lockedUsers: Array<{ id: string }> = await tx.$queryRaw`
      SELECT id FROM "User"
      WHERE id = ${loadStats[0].id}
      FOR UPDATE SKIP LOCKED
    `

    if (!lockedUsers[0]) {
      // 다른 트랜잭션이 먼저 잠금 획득 → UNASSIGNED 폴백
      await tx.customer.update({
        where: { id: customerId },
        data: { status: 'UNASSIGNED' },
      })

      const adminUser = await tx.user.findFirst({
        where: { role: 'ADMIN' },
        select: { id: true },
      })

      if (adminUser) {
        await tx.consultationLog.create({
          data: {
            customerId,
            authorId: adminUser.id,
            content: '배정 처리 중 충돌이 발생하여 UNASSIGNED 상태로 전환되었습니다.',
            source: 'SYSTEM',
          },
        })
      }

      return null
    }

    // 3단계: Assignment 생성 + Customer 상태 ACTIVE로 업데이트
    const [assignment] = await Promise.all([
      tx.assignment.create({
        data: {
          customerId,
          consultantId: lockedUsers[0].id,
          reason: 'ROUND_ROBIN',
        },
      }),
      tx.customer.update({
        where: { id: customerId },
        data: { status: 'ACTIVE' },
      }),
    ])

    return assignment
  })
}

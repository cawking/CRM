import { cache } from 'react'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getTranslations } from 'next-intl/server'
import { getLocale, getMessages } from 'next-intl/server'

/**
 * Vercel Best Practice: React.cache()를 사용한 서버 사이드 요청 중복 제거
 *
 * 한 요청 내에서 동일한 함수가 여러 번 호출되더라도
 * 실제로는 한 번만 실행되고 결과가 캐싱됩니다.
 *
 * 이는 Next.js의 렌더링 과정에서 여러 컴포넌트가
 * 동일한 데이터를 요청할 때 성능을 크게 향상시킵니다.
 */

// 세션 정보 캐싱 - 한 요청당 한 번만 실행
export const getCachedSession = cache(async () => {
  return await getServerSession(authOptions)
})

// 번역 데이터 캐싱 - namespace별로 캐싱
export const getCachedTranslations = cache(async (namespace?: string) => {
  return await getTranslations(namespace)
})

// 로케일 정보 캐싱
export const getCachedLocale = cache(async () => {
  return await getLocale()
})

// 메시지 데이터 캐싱
export const getCachedMessages = cache(async () => {
  return await getMessages()
})

// 사용자 정보 캐싱
export const getCachedUser = cache(async (userId: string) => {
  return await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  })
})

// 고객 상세 정보 캐싱
export const getCachedCustomer = cache(async (customerId: string) => {
  return await prisma.customer.findUnique({
    where: { id: customerId },
    include: {
      assignments: {
        where: { activeTo: null },
        include: {
          consultant: {
            select: { id: true, name: true, email: true },
          },
        },
        take: 1,
      },
    },
  })
})

// 고객 목록 카운트 캐싱 (검색 조건별)
export const getCachedCustomerCount = cache(async (where: any) => {
  return await prisma.customer.count({ where })
})

// 조교 목록 캐싱
export const getCachedConsultants = cache(async () => {
  return await prisma.user.findMany({
    where: { role: 'CONSULTANT' },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: 'desc' },
  })
})

// 정산 데이터 캐싱
export const getCachedSettlements = cache(async (consultantId?: string, month?: string) => {
  const where: any = {}

  if (consultantId) {
    where.consultantId = consultantId
  }

  if (month) {
    const [year, monthNum] = month.split('-').map(Number)
    const startDate = new Date(year, monthNum - 1, 1)
    const endDate = new Date(year, monthNum, 0, 23, 59, 59, 999)

    where.month = {
      gte: startDate,
      lte: endDate,
    }
  }

  return await prisma.settlement.findMany({
    where,
    include: {
      consultant: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { month: 'desc' },
  })
})

// 대시보드 통계 캐싱
export const getCachedDashboardStats = cache(async (userId: string, role: string) => {
  const baseWhere = { deletedAt: null }

  if (role === 'CONSULTANT') {
    const [totalCustomers, activeCustomers, pendingCustomers, recentLogs] = await Promise.all([
      prisma.customer.count({
        where: {
          ...baseWhere,
          assignments: {
            some: {
              consultantId: userId,
              activeTo: null,
            },
          },
        },
      }),
      prisma.customer.count({
        where: {
          ...baseWhere,
          status: 'ACTIVE',
          assignments: {
            some: {
              consultantId: userId,
              activeTo: null,
            },
          },
        },
      }),
      prisma.customer.count({
        where: {
          ...baseWhere,
          status: 'PENDING',
          assignments: {
            some: {
              consultantId: userId,
              activeTo: null,
            },
          },
        },
      }),
      prisma.consultationLog.count({
        where: {
          consultantId: userId,
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),
    ])

    return {
      totalCustomers,
      activeCustomers,
      pendingCustomers,
      recentLogs,
    }
  } else {
    // Admin stats
    const [totalCustomers, totalConsultants, activeCustomers, totalRevenue] = await Promise.all([
      prisma.customer.count({ where: baseWhere }),
      prisma.user.count({ where: { role: 'CONSULTANT' } }),
      prisma.customer.count({
        where: {
          ...baseWhere,
          status: 'ACTIVE',
        },
      }),
      prisma.payment.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { amount: true },
      }),
    ])

    return {
      totalCustomers,
      totalConsultants,
      activeCustomers,
      totalRevenue: totalRevenue._sum.amount || 0,
    }
  }
})

/**
 * 캐시 무효화 헬퍼
 *
 * React.cache()는 요청별로 캐싱되므로
 * 다음 요청에서는 자동으로 새로운 데이터를 가져옵니다.
 *
 * 클라이언트 사이드에서 데이터 변경 후
 * router.refresh()를 호출하면 서버 컴포넌트가 다시 실행되어
 * 새로운 데이터를 가져옵니다.
 */
export function invalidateServerCache() {
  // Next.js의 revalidate 메커니즘 사용
  // 이는 클라이언트에서 router.refresh() 호출로 처리됨
  return
}
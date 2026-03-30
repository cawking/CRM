'use client'

import { useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, usePathname } from 'next/navigation'

export default function PasswordChangeCheck() {
  const { data: session } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const user = session?.user as any

  useEffect(() => {
    // 조교가 초기 비밀번호 미변경시 설정 페이지로 리다이렉트
    if (user?.role === 'CONSULTANT' && user?.mustChangePassword === true) {
      // 설정 페이지가 아닌 경우에만 리다이렉트
      if (!pathname.startsWith('/dashboard/settings')) {
        router.push('/dashboard/settings?mustChangePassword=true')
      }
    }
  }, [user, pathname, router])

  // 조교가 비밀번호 미변경 시 경고 표시
  if (user?.role === 'CONSULTANT' && user?.mustChangePassword === true && !pathname.startsWith('/dashboard/settings')) {
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-900 rounded-xl p-6 max-w-md w-full">
          <h2 className="text-lg font-bold mb-2">비밀번호 변경 필요</h2>
          <p className="text-[15px] text-gray-600 dark:text-gray-400 mb-4">
            보안을 위해 초기 비밀번호를 변경해야 합니다.
            변경 전까지 다른 기능을 사용할 수 없습니다.
          </p>
          <button
            onClick={() => router.push('/dashboard/settings')}
            className="w-full bg-blue-600 text-white rounded-lg px-4 py-2 hover:bg-blue-700"
          >
            비밀번호 변경하러 가기
          </button>
        </div>
      </div>
    )
  }

  return null
}
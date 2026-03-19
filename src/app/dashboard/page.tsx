import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  const user = session?.user as any

  // 초기 패스워드 사용 중인 경우 설정 페이지로 리다이렉트
  if (user?.mustChangePassword) {
    redirect('/dashboard/settings?mustChangePassword=true')
  }

  redirect('/dashboard/customers')
}

import fetch from 'node-fetch'

async function testConsultantLogin() {
  console.log('🔐 조교1 초기 비밀번호 로그인 테스트 시작...\n')

  try {
    // TC-C001: 초기 비밀번호로 로그인
    console.log('TC-C001: 초기 비밀번호 로그인 테스트')
    console.log('  계정: consultant1@test.com')
    console.log('  비밀번호: whry1234!')

    const loginResponse = await fetch('http://localhost:3000/api/auth/callback/credentials', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        username: 'consultant1@test.com',
        password: 'whry1234!',
        csrfToken: '', // 실제로는 CSRF 토큰이 필요할 수 있음
      }),
      redirect: 'manual',
    })

    console.log('  응답 상태:', loginResponse.status)
    console.log('  리다이렉트:', loginResponse.headers.get('location'))

    if (loginResponse.status === 302 || loginResponse.status === 303) {
      const location = loginResponse.headers.get('location')
      if (location?.includes('/dashboard/settings') || location?.includes('mustChangePassword')) {
        console.log('  ✅ PASS: 비밀번호 변경 페이지로 리다이렉트됨')
        return true
      } else {
        console.log('  ❌ FAIL: 예상하지 않은 리다이렉트 -', location)
        return false
      }
    } else {
      console.log('  ❌ FAIL: 로그인 실패')
      return false
    }
  } catch (error) {
    console.error('❌ 테스트 실행 오류:', error)
    return false
  }
}

// API를 통한 세션 확인
async function checkSession() {
  try {
    const response = await fetch('http://localhost:3000/api/auth/session')
    const session = await response.json()
    console.log('\n📋 현재 세션 정보:')
    console.log(JSON.stringify(session, null, 2))
  } catch (error) {
    console.error('세션 확인 실패:', error)
  }
}

async function main() {
  const result = await testConsultantLogin()
  await checkSession()

  console.log('\n=============================')
  console.log('테스트 결과:', result ? '✅ 통과' : '❌ 실패')
  console.log('=============================\n')
}

main()
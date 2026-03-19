import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function createUser() {
  try {
    // 이미 존재하는지 확인
    const existing = await prisma.user.findUnique({
      where: { email: 'whry1@google.com' }
    })

    if (existing) {
      console.log('User already exists!')
      return
    }

    // 비밀번호 해시 생성
    const hashedPassword = await bcrypt.hash('whry1234!', 12)

    // 사용자 생성
    const user = await prisma.user.create({
      data: {
        email: 'whry1@google.com',
        name: 'whry1',
        password: hashedPassword,
        role: 'CONSULTANT',
        isActive: true,
        isAssignable: true,
        mustChangePassword: true
      }
    })

    console.log('✅ User created successfully!')
    console.log('Email:', user.email)
    console.log('Name:', user.name)
    console.log('Role:', user.role)
    console.log('MustChangePassword:', user.mustChangePassword)
  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

createUser()

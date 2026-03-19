import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkUser() {
  try {
    const user = await prisma.user.findUnique({
      where: { email: 'whry1@google.com' }
    })

    console.log('User found:', user ? 'YES' : 'NO')
    if (user) {
      console.log('Email:', user.email)
      console.log('Name:', user.name)
      console.log('Role:', user.role)
      console.log('IsActive:', user.isActive)
      console.log('MustChangePassword:', user.mustChangePassword)
      console.log('Password hash (first 20 chars):', user.password?.substring(0, 20))
      console.log('Password hash length:', user.password?.length)
    } else {
      console.log('User not found in database')
    }
  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkUser()

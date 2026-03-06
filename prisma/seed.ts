import { config } from 'dotenv'
import { resolve } from 'path'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Client } from 'pg'
import bcrypt from 'bcryptjs'

// Load .env.local FIRST before anything else
config({ path: resolve(__dirname, '../.env.local') })

const client = new Client({
  connectionString: process.env.DATABASE_URL,
})

const adapter = new PrismaPg(client)
const prisma = new PrismaClient({ adapter })

async function main() {
  const email = process.env.ADMIN_SEED_EMAIL
  const password = process.env.ADMIN_SEED_PASSWORD

  if (!email || !password) {
    throw new Error('ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD must be set in environment variables')
  }

  const hashedPassword = await bcrypt.hash(password, 12)

  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: '관리자',
      password: hashedPassword,
      role: 'ADMIN',
      isActive: true,
      isAssignable: false,
      mustChangePassword: true,
    },
  })

  console.log(`✅ Admin user upserted: ${admin.email} (id: ${admin.id})`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    await client.end()
  })

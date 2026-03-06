const dotenv = require('dotenv');
// 컨테이너(프로덕션) 환경에서는 env_file로 이미 환경변수가 주입되므로
// .env.local 로드를 건너뛴다. 로컬 개발 환경에서만 로드한다.
if (process.env.NODE_ENV !== 'production') {
  dotenv.config({ path: './.env.local' });
}

const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Client } = require('pg');
const bcrypt = require('bcryptjs');

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

const adapter = new PrismaPg(client);
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = process.env.ADMIN_SEED_EMAIL || 'admin@crm.local';
  const password = process.env.ADMIN_SEED_PASSWORD || 'Admin1234!';

  if (!email || !password) {
    throw new Error('ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD must be set in environment variables');
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  // CI 환경에서는 비밀번호 변경 강제 리다이렉트 없이 E2E 테스트 진행
  const mustChangePassword = !process.env.CI;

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
      mustChangePassword,
    },
  });

  console.log(`✅ Admin user upserted: ${admin.email} (id: ${admin.id})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await client.end();
  });

#!/bin/sh
set -e

echo "🔄 Running database migrations..."
npx prisma migrate deploy
if [ $? -ne 0 ]; then
  echo "❌ Migration failed. Exiting."
  exit 1
fi

echo "🌱 Running seed..."
# seed.js는 컨테이너 환경에서 이미 env_file로 주입된 환경변수를 사용한다.
# dotenv 로드 없이 process.env를 직접 참조하도록 NODE_ENV를 production으로 설정
NODE_ENV=production node prisma/seed.js || echo "⚠️ Seed skipped (may already exist)"

echo "🚀 Starting Next.js..."
exec node server.js

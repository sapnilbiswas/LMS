const { PrismaClient } = require('@prisma/client');
const Redis = require('ioredis');

const prisma = new PrismaClient();
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

async function run() {
  const contests = await prisma.contest.findMany({
    include: { contestProblems: true }
  });
  
  for (const c of contests) {
    if (c.scoringMode === 'POINTS') {
      console.log(`Contest: ${c.title} (${c.id}) - POINTS`);
      const key = `leaderboard:${c.id}`;
      const data = await redis.zrevrange(key, 0, -1, 'WITHSCORES');
      console.log('Leaderboard Data:', data);
    }
  }
}

run().catch(console.error).finally(() => {
  prisma.$disconnect();
  redis.quit();
});

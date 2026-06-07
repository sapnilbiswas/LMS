const { PrismaClient } = require('@prisma/client');
const { redisConnection } = require('./src/config/queue');
const { LeaderboardService } = require('./src/services/leaderboard');
const prisma = new PrismaClient();

async function run() {
  const contestId = 'cmpxzf3tf0003112vz965zjjy';
  const subs = await prisma.submission.findMany({
    where: { contestId },
    distinct: ['userId'],
    select: { userId: true }
  });
  console.log(`Recalculating for ${subs.length} users`);
  for(let s of subs) {
    await LeaderboardService.recalculateUserScore(contestId, s.userId);
  }
  
  const data = await redisConnection.zrevrange(`leaderboard:${contestId}`, 0, -1, 'WITHSCORES');
  console.log('Redis after recalc:', data);
}

run().catch(console.error).finally(() => {
  prisma.$disconnect();
  redisConnection.quit();
});

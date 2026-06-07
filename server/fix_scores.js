const { PrismaClient } = require('@prisma/client');
const { redisConnection } = require('./src/config/queue');
const { LeaderboardService } = require('./src/services/leaderboard');
const prisma = new PrismaClient();

async function run() {
  const contests = await prisma.contest.findMany({ select: { id: true, title: true } });
  for (const contest of contests) {
    console.log(`Recalculating contest: ${contest.title}`);
    const subs = await prisma.submission.findMany({
      where: { contestId: contest.id },
      distinct: ['userId'],
      select: { userId: true }
    });
    for(const s of subs) {
      await LeaderboardService.recalculateUserScore(contest.id, s.userId);
    }
  }
}

run().catch(console.error).finally(() => {
  prisma.$disconnect();
  redisConnection.quit();
});

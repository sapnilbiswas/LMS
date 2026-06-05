import { prisma } from './src/config/prisma';
import { LeaderboardService } from './src/services/leaderboard';

async function run() {
  const contests = await prisma.contest.findMany({});
  for (const contest of contests) {
    const submissions = await prisma.submission.findMany({
      where: { contestId: contest.id },
      distinct: ['userId'],
      select: { userId: true }
    });
    console.log(`Contest ${contest.id}: Recalculating for ${submissions.length} users`);
    for (const sub of submissions) {
      await LeaderboardService.recalculateUserScore(contest.id, sub.userId);
    }
  }
  console.log('Done!');
  process.exit(0);
}

run().catch(console.error);

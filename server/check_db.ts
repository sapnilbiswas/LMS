import { prisma } from './src/config/prisma';

async function run() {
  const contests = await prisma.contest.findMany({
    include: {
      contestProblems: true
    }
  });
  console.log("CONTESTS:");
  for (const c of contests) {
    console.log(`- ${c.id} / ${c.title} (Mode: ${c.scoringMode})`);
    for (const cp of c.contestProblems) {
        console.log(`  - Prob: ${cp.problemId}, Points: ${cp.points}`);
    }
  }

  const submissions = await prisma.submission.findMany({
    take: 10,
    orderBy: { createdAt: 'desc' }
  });
  console.log("\nLATEST SUBMISSIONS:");
  for (const sub of submissions) {
    console.log(`- ID: ${sub.id}, Contest: ${sub.contestId}, Prob: ${sub.problemId}, Verdict: ${sub.verdict}, Passed: ${sub.passedCount}/${sub.totalCount}`);
  }

  const leaderboardKeys = await (prisma as any).$queryRawUnsafe(`SELECT 1`); // Just to check connection
}

run().catch(console.error).finally(() => process.exit(0));

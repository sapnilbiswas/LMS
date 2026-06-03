import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const userId = "test";
  const start = Date.now();
  
  const [solvedStats, activityMapRaw, distinctAcDatesRaw, basicStats, recentACs] = await Promise.all([
    prisma.$queryRaw`
      SELECT p.difficulty, COUNT(DISTINCT s."problemId") as count
      FROM "Submission" s
      JOIN "Problem" p ON s."problemId" = p.id
      WHERE s."userId" = ${userId} AND s.verdict = 'AC'
      GROUP BY p.difficulty
    `,
    prisma.$queryRaw`
      SELECT DATE("createdAt") as date, COUNT(*) as count
      FROM "Submission"
      WHERE "userId" = ${userId} AND "createdAt" >= NOW() - INTERVAL '1 year'
      GROUP BY DATE("createdAt")
    `,
    prisma.$queryRaw`
      SELECT DISTINCT DATE("createdAt") as date 
      FROM "Submission" 
      WHERE "userId" = ${userId} AND verdict = 'AC'
      ORDER BY date DESC
    `,
    prisma.$queryRaw`
      SELECT 
        (SELECT COUNT(*) FROM "Submission" WHERE "userId" = ${userId}) as "totalSubmissions",
        (SELECT COUNT(*) FROM "ContestRegistration" WHERE "userId" = ${userId}) as "contestsJoined"
    `,
    prisma.submission.findMany({
      where: { userId, verdict: 'AC' },
      orderBy: { createdAt: 'desc' },
      take: 15,
      select: { id: true, createdAt: true, problem: { select: { id: true, title: true } } }
    })
  ]);

  console.log("Parallel Time:", Date.now() - start, "ms");
}
main().catch(console.error).finally(() => prisma.$disconnect());

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const userId = "test";
  const start = Date.now();
  
  const result = await prisma.$queryRaw`
    SELECT
      (
        SELECT json_agg(json_build_object('difficulty', difficulty, 'count', count))
        FROM (
          SELECT p.difficulty, COUNT(DISTINCT s."problemId") as count
          FROM "Submission" s
          JOIN "Problem" p ON s."problemId" = p.id
          WHERE s."userId" = ${userId} AND s.verdict = 'AC'
          GROUP BY p.difficulty
        ) t
      ) as "solvedStats",
      (
        SELECT json_agg(json_build_object('date', date, 'count', count))
        FROM (
          SELECT DATE("createdAt") as date, COUNT(*) as count
          FROM "Submission"
          WHERE "userId" = ${userId} AND "createdAt" >= NOW() - INTERVAL '1 year'
          GROUP BY DATE("createdAt")
        ) t
      ) as "activityMapRaw",
      (
        SELECT json_agg(json_build_object('date', date))
        FROM (
          SELECT DISTINCT DATE("createdAt") as date 
          FROM "Submission" 
          WHERE "userId" = ${userId} AND verdict = 'AC'
          ORDER BY date DESC
        ) t
      ) as "distinctAcDatesRaw",
      (SELECT COUNT(*) FROM "Submission" WHERE "userId" = ${userId}) as "totalSubmissions",
      (SELECT COUNT(*) FROM "ContestRegistration" WHERE "userId" = ${userId}) as "contestsJoined"
  `;

  console.log("Mega Query Time:", Date.now() - start, "ms");
}
main().catch(console.error).finally(() => prisma.$disconnect());

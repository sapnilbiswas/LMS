import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const userId = "test";
  const megaQueryResult = await prisma.$queryRaw`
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
      (
        SELECT json_agg(json_build_object('id', id, 'createdAt', "createdAt", 'problem', json_build_object('id', "problemId", 'title', title)))
        FROM (
          SELECT s.id, s."createdAt", p.id as "problemId", p.title as title
          FROM "Submission" s
          JOIN "Problem" p ON s."problemId" = p.id
          WHERE s."userId" = ${userId} AND s.verdict = 'AC'
          ORDER BY s."createdAt" DESC
          LIMIT 15
        ) t
      ) as "recentACs",
      (SELECT COUNT(*) FROM "Submission" WHERE "userId" = ${userId}) as "totalSubmissions",
      (SELECT COUNT(*) FROM "ContestRegistration" WHERE "userId" = ${userId}) as "contestsJoined"
  `;
  console.log(megaQueryResult);
}
main().catch(e => { console.error("ERROR:"); console.error(e); }).finally(() => prisma.$disconnect());

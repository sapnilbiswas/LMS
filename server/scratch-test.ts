import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const userId = "test";
  const start = Date.now();
  
  // 1. Grouped problems count
  const counts = await prisma.$queryRaw`
    SELECT difficulty, COUNT(*) as count
    FROM "Problem"
    WHERE visibility = 'PUBLIC' 
       OR (visibility = 'CONTEST_ONLY' AND "lockedUntil" <= NOW())
    GROUP BY difficulty
  `;
  
  // 2. Activity Map
  const activityMap = await prisma.$queryRaw`
    SELECT DATE("createdAt") as date, COUNT(*) as count
    FROM "Submission"
    WHERE "userId" = ${userId} AND "createdAt" >= NOW() - INTERVAL '1 year'
    GROUP BY DATE("createdAt")
  `;

  // 3. Distinct AC dates
  const uniqueAcDates = await prisma.$queryRaw`
    SELECT DISTINCT DATE("createdAt") as date 
    FROM "Submission" 
    WHERE "userId" = ${userId} AND verdict = 'AC'
    ORDER BY date DESC
  `;

  console.log("Time:", Date.now() - start, "ms");
  console.log(counts);
}
main().catch(console.error).finally(() => prisma.$disconnect());

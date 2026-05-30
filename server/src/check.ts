import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const userId = 'cmps9856o0001rh8mlljxfi1y'; // harsh tripathi
  const collegeId = null;

  const whereClause: any = {
    OR: [
      { isGlobal: true },
      {
        AND: [
          { isPublic: true },
          { collegeId: collegeId }
        ]
      },
      {
        classroom: {
          members: { some: { userId: userId } }
        }
      }
    ]
  };

  const contests = await prisma.contest.findMany({
    where: whereClause,
    orderBy: { startTime: 'desc' }
  });

  console.log('Query Result:', contests);
}

main().catch(console.error).finally(() => prisma.$disconnect());

main().catch(console.error).finally(() => prisma.$disconnect());

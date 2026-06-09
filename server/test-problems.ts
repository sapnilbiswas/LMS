import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
      const where: any = {
        OR: [
          { visibility: 'PUBLIC' },
          { 
            visibility: 'CONTEST_ONLY', 
            lockedUntil: { lte: new Date() } 
          }
        ]
      };

      const problems = await prisma.problem.findMany({
        where,
        select: {
          id: true,
          displayId: true,
          title: true,
          slug: true,
          difficulty: true,
          tags: true,
        },
        orderBy: { displayId: 'asc' },
        skip: 0,
        take: 20
      });

      console.log('Fetched problems count:', problems.length);
      if (problems.length > 0) {
        console.log('First problem:', problems[0]);
      }
  } catch (error: any) {
    console.error("ERROR:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();

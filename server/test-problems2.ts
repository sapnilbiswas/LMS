import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
      const problems = await prisma.problem.findMany({
        select: {
          id: true,
          url: true,
        },
        take: 1
      });
      console.log('Problem:', problems[0]);
  } catch (error: any) {
    console.error("ERROR:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();

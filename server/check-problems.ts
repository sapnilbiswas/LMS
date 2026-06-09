import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    const total = await prisma.problem.count();
    console.log('Total problems:', total);
    
    const visibilityCounts = await prisma.problem.groupBy({
      by: ['visibility'],
      _count: { _all: true }
    });
    console.log('Visibility counts:', visibilityCounts);

    const firstFew = await prisma.problem.findMany({ take: 3, select: { title: true, visibility: true } });
    console.log('Sample problems:', firstFew);
  } catch (error: any) {
    console.error("PRISMA ERROR:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();

import { tenantScopedPrisma } from './src/config/prisma';

async function main() {
  try {
      const prisma = tenantScopedPrisma(null);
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
    process.exit(0);
  }
}

main();

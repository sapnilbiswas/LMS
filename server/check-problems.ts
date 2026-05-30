import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const problems = await prisma.problem.findMany({
    select: { id: true, title: true, visibility: true }
  });
  console.log(problems);
}
main().catch(console.error).finally(() => prisma.$disconnect());

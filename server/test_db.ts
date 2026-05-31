import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const problem = await prisma.problem.findFirst();
  if (problem) {
    console.log(problem.id);
  }
}
main();

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
import { ProblemService } from './src/services/problem';

async function main() {
  try {
    const problems = await prisma.problem.findMany({ take: 1, orderBy: { createdAt: 'desc' } });
    if (problems.length === 0) {
      console.log("No problems found");
      return;
    }
    const problem = await ProblemService.getProblem(prisma, problems[0].id);
    console.log(problem.testcases);
  } catch(e) {
    console.error(e);
  }
}
main();

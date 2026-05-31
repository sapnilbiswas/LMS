import { ProblemService } from './services/problem';
import { tenantScopedPrisma } from './config/prisma';

async function main() {
  try {
    const prisma = tenantScopedPrisma('dummy-college-id');
    const problems = await ProblemService.listProblems(prisma, {});
    console.log('Problems found:', problems.data.length);
  } catch (err) {
    console.error('Error fetching problems:', err);
  }
}

main();

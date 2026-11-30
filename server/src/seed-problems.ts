import { ProblemService } from './services/problem';
import { tenantScopedPrisma } from './config/prisma';

async function main() {
  const prisma = tenantScopedPrisma();
  
  // Get an admin user
  const admin = await prisma.user.findFirst({ where: { role: 'SUPER_ADMIN' } });
  if (!admin) throw new Error('No admin found');

  try {
    const problem = await ProblemService.createProblem(prisma, admin.id, null, {
      title: 'Test Problem ' + Date.now(),
      statementMd: 'Test statement',
      difficulty: 'EASY',
      tags: ['Array', 'Math'],
      constraints: '1 <= N <= 10^5',
      inputFormat: 'The first line contains an integer T...',
      outputFormat: 'For each test case, output...',
      explanation: 'Explanation for sample testcase',
    });

    console.log('Problem created:', problem.id);

    const testcases = [
      { input: '1\n', output: '2\n', isSample: true },
      { input: '2\n', output: '3\n', isSample: false }
    ];

    const cases = await ProblemService.uploadTestcasesFromJson(prisma, problem.id, testcases);
    console.log('Testcases uploaded:', cases);
  } catch (err) {
    console.error('Error:', err);
  }
}

main().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });

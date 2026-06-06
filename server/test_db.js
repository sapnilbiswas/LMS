const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkDb() {
  console.time('count');
  const user = await prisma.user.findUnique({ where: { email: 'test@cb.in' } });
  
  if (!user) {
    console.log('User not found');
    return;
  }
  
  const pCount = await prisma.problem.count();
  const sCount = await prisma.submission.count({ where: { userId: user.id } });
  const cCount = await prisma.contest.count();
  
  console.log(`Problems: ${pCount}, Submissions for user: ${sCount}, Contests: ${cCount}`);
  console.timeEnd('count');
  
  console.time('stats query');
  // run the exact OR query
  await prisma.problem.count({
    where: {
      OR: [
        { visibility: 'PUBLIC' },
        { visibility: 'CONTEST_ONLY', lockedUntil: { lte: new Date() } }
      ]
    }
  });
  console.timeEnd('stats query');
}
checkDb().finally(() => prisma.$disconnect());

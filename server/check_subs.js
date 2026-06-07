const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const contest = await prisma.contest.findUnique({
    where: { id: 'cmpxzf3tf0003112vz965zjjy' },
    include: { contestProblems: true }
  });
  
  console.log(`Contest: ${contest.title} (Scoring: ${contest.scoringMode}, Type: ${contest.type})`);
  const subs = await prisma.submission.findMany({
    where: { contestId: contest.id },
    take: 50,
    orderBy: { createdAt: 'desc' },
    select: { userId: true, problemId: true, verdict: true, passedCount: true, totalCount: true, context: true }
  });
  console.log(`Submissions for this contest:`, subs.length);
  for(let i=0; i<Math.min(5, subs.length); i++) {
    console.log(subs[i]);
  }
}

run().catch(console.error).finally(() => {
  prisma.$disconnect();
});

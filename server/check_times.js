const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const contest = await prisma.contest.findUnique({
    where: { id: 'cmpxzf3tf0003112vz965zjjy' },
  });
  console.log(`Contest: ${contest.title}, endTime: ${contest.endTime}`);
  
  const subs = await prisma.submission.findMany({
    where: { contestId: contest.id },
    take: 5,
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true }
  });
  for(let s of subs) {
    console.log(`Submission at: ${s.createdAt}`);
  }
}

run().catch(console.error).finally(() => prisma.$disconnect());

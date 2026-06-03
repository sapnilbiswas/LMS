const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const now = new Date();
  const whereClause = {
    OR: [
      { isGlobal: true },
      { classroomId: { in: [] } },
      { AND: [ { isPublic: true }, { collegeId: 'cmpreilpf0000bwfabg3xo5g3' } ] }
    ],
    startTime: { lte: now },
    endTime: { gte: now }
  };

  const contests = await prisma.contest.findMany({
    where: whereClause,
    select: { id: true, title: true, isGlobal: true }
  });
  console.log("Filtered:", contests);
}
main().catch(console.error).finally(() => prisma.$disconnect());

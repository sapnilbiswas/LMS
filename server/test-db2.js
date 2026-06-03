const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const orConditions = [
    { isGlobal: true },
    { classroomId: { in: [] } }
  ];

  orConditions.push({
    AND: [
      { isPublic: true },
      { collegeId: 'cmpreilpf0000bwfabg3xo5g3' }
    ]
  });
  
  const whereClause = { OR: orConditions };

  const contests = await prisma.contest.findMany({
    where: whereClause,
    select: { id: true, title: true, isGlobal: true }
  });
  console.log(contests);
}
main().catch(console.error).finally(() => prisma.$disconnect());

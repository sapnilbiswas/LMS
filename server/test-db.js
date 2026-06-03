const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const contests = await prisma.contest.findMany({
    select: { id: true, title: true, isGlobal: true, startTime: true, endTime: true }
  });
  const now = new Date();
  const active = contests.filter(c => c.startTime <= now && c.endTime >= now);
  console.log("Active Global Contests:", active.filter(c => c.isGlobal));
}
main().catch(console.error).finally(() => prisma.$disconnect());

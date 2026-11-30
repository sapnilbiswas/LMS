import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const contests = await prisma.contest.findMany({ select: { id: true, title: true, isProctored: true } });
  console.log(contests);
}
main().catch(console.error).finally(() => prisma.$disconnect());

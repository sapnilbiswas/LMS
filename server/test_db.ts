import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const users = await prisma.user.findMany({ include: { _count: { select: { submissions: true } } } });
  console.log(users.map(u => `${u.email}: ${u._count.submissions} submissions`));
}
main().finally(() => prisma.$disconnect());

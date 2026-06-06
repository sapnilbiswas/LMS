import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const lc = await prisma.leetCodeProfile.findMany({});
  console.log("LeetCode Profiles:");
  console.table(lc);

  const cf = await prisma.codeforcesProfile.findMany({});
  console.log("Codeforces Profiles:");
  console.table(cf);

  const cc = await prisma.codeChefProfile.findMany({});
  console.log("CodeChef Profiles:");
  console.table(cc);
}

main().catch(console.error).finally(() => prisma.$disconnect());

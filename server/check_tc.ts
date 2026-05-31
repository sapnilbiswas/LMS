import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const tcs = await prisma.testcase.findMany({ where: { problemId: 'cmps2i0jq000112tnq3ic9mwu' } });
  console.log(JSON.stringify(tcs, null, 2));
}
main().catch(console.error).finally(() => prisma.$disconnect());

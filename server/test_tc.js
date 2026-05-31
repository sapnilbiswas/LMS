const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const p = await prisma.problem.findUnique({
    where: { id: "cmps2i0jq000112tnq3ic9mwu" },
    include: { testcases: true }
  });
  console.log(JSON.stringify(p, null, 2));
}
main();

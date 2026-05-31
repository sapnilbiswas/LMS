const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const problems = await prisma.problem.findMany();
  console.log(`Found ${problems.length} problems total.`);

  for (const p of problems) {
    console.log(`- [${p.displayId}] ${p.title} (${p.id})`);
  }
}

main()
  .catch(e => {
    console.error(e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

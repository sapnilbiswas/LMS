import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const problems = await prisma.problem.findMany();
  console.log(`Found ${problems.length} problems total.`);

  // Let's print out their titles and IDs
  for (const p of problems) {
    console.log(`- ${p.title} (${p.id})`);
  }
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

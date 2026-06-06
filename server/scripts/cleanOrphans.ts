import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const codeforcesUsername = 'harshkoli1255';
  const codeChefUsername = 'harshkoili';

  console.log("Deleting orphaned profiles...");

  try {
    await prisma.codeforcesProfile.delete({ where: { username: codeforcesUsername } });
    console.log(`Deleted Codeforces profile: ${codeforcesUsername}`);
  } catch (e) {
    console.log(`Codeforces profile not found or already deleted.`);
  }

  try {
    await prisma.codeChefProfile.delete({ where: { username: codeChefUsername } });
    console.log(`Deleted CodeChef profile: ${codeChefUsername}`);
  } catch (e) {
    console.log(`CodeChef profile not found or already deleted.`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());

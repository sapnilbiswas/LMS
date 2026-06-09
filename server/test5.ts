import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  await prisma.$executeRawUnsafe(`UPDATE "LeetCodeProfile" SET "isVerified" = false WHERE "username" != 'harshtri11';`);
  await prisma.$executeRawUnsafe(`UPDATE "CodeforcesProfile" SET "isVerified" = false WHERE "username" != 'harshkoli1255';`);
  await prisma.$executeRawUnsafe(`UPDATE "CodeChefProfile" SET "isVerified" = false;`);
  
  console.log("Reverted all other students to unverified.");
  process.exit(0);
}
main();

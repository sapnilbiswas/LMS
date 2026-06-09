import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  await prisma.$executeRawUnsafe(`UPDATE "LeetCodeProfile" SET "isVerified" = true;`);
  await prisma.$executeRawUnsafe(`UPDATE "CodeforcesProfile" SET "isVerified" = true;`);
  await prisma.$executeRawUnsafe(`UPDATE "CodeChefProfile" SET "isVerified" = true;`);
  
  console.log("Updated all existing profiles to isVerified = true.");
  process.exit(0);
}
main();

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  try {
    await prisma.$executeRawUnsafe(`ALTER TABLE "LeetCodeProfile" ADD COLUMN "isVerified" BOOLEAN NOT NULL DEFAULT false;`);
    console.log("LeetCodeProfile updated");
  } catch(e: any) { console.error(e.message) }

  try {
    await prisma.$executeRawUnsafe(`ALTER TABLE "CodeforcesProfile" ADD COLUMN "isVerified" BOOLEAN NOT NULL DEFAULT false;`);
    console.log("CodeforcesProfile updated");
  } catch(e: any) { console.error(e.message) }

  try {
    await prisma.$executeRawUnsafe(`ALTER TABLE "CodeChefProfile" ADD COLUMN "isVerified" BOOLEAN NOT NULL DEFAULT false;`);
    console.log("CodeChefProfile updated");
  } catch(e: any) { console.error(e.message) }
  
  process.exit(0);
}
main();

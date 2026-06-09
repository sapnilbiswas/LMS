import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  await prisma.codeforcesProfile.updateMany({
    where: { username: 'harshkoli1255' },
    data: { isVerified: true }
  });
  
  await prisma.leetCodeProfile.updateMany({
    where: { username: 'harshtri11' },
    data: { isVerified: true }
  });
  
  console.log("Verified both profiles manually.");
  process.exit(0);
}
main();

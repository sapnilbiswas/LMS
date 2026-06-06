import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const userId = 'cmpu1efqx0000ggvnz6tdpydr'; // Harsh Tripathi
  
  // 1. Check if user has LeetCode profile
  let lc = await prisma.leetCodeProfile.findUnique({ where: { userId } });
  console.log("Before delete:", lc);

  // 2. Delete it (simulate disconnect)
  if (lc) {
    await prisma.leetCodeProfile.delete({ where: { userId } });
    console.log("Deleted");
  }

  // 3. Try to find by username
  let exist = await prisma.leetCodeProfile.findUnique({ where: { username: 'harshkoli1255' } });
  console.log("Existing by username:", exist);

}

main().catch(console.error).finally(() => prisma.$disconnect());

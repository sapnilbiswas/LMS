import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    const user = await prisma.user.findUnique({
      where: { email: 'kk@g.com' }
    });

    if (user) {
      await prisma.leetCodeProfile.updateMany({
        where: { userId: user.id },
        data: { isVerified: false }
      });
      await prisma.codeforcesProfile.updateMany({
        where: { userId: user.id },
        data: { isVerified: false }
      });
      await prisma.codeChefProfile.updateMany({
        where: { userId: user.id },
        data: { isVerified: false }
      });
      console.log('Successfully unverified all platforms for kk@g.com');
    }
  } catch (error: any) {
    console.error("PRISMA ERROR:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();

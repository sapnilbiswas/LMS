import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    const user = await prisma.user.findUnique({
      where: { email: 'kk@g.com' },
      include: {
        leetCodeProfile: true,
        codeforcesProfile: true,
        codeChefProfile: true,
      }
    });
    console.log(JSON.stringify(user, null, 2));
  } catch (error: any) {
    console.error("PRISMA ERROR:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();

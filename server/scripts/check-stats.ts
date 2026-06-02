import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function check() {
  const user = await prisma.user.findFirst({ where: { role: 'USER' } });
  if (!user) {
    console.log('No user found');
    return;
  }
  
  const recentSubmissions = await prisma.submission.findMany({
    where: { userId: user.id },
    select: { createdAt: true }
  });

  console.log('Total submissions:', recentSubmissions.length);

  const activityMap: Record<string, number> = {};
  recentSubmissions.forEach((s: any) => {
    const dString = new Date(s.createdAt).toDateString();
    activityMap[dString] = (activityMap[dString] || 0) + 1;
  });

  console.log('Activity Map:', activityMap);
}

check().catch(console.error).finally(() => prisma.$disconnect());

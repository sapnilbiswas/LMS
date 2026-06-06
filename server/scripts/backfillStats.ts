import { PrismaClient } from '@prisma/client';
import { PlatformSyncService } from '../src/services/platformSync';

const prisma = new PrismaClient();

async function backfillUser(user: any) {
  console.log(`Backfilling for user ${user.name} (${user.email})...`);

  if (user.leetCodeProfile?.username) {
    const lcMap = await PlatformSyncService.fetchLeetCodeHeatmap(user.leetCodeProfile.username);
    for (const [dateStr, submissions] of Object.entries(lcMap)) {
      if (!submissions) continue;
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) continue;
      await prisma.platformDailyStats.upsert({
        where: {
          userId_platform_date: {
            userId: user.id,
            platform: 'leetcode',
            date: d
          }
        },
        create: {
          userId: user.id,
          platform: 'leetcode',
          date: d,
          submissions
        },
        update: {
          submissions
        }
      });
    }
    console.log(` - Backfilled LeetCode stats.`);
  }

  if (user.codeforcesProfile?.username) {
    const cfMap = await PlatformSyncService.fetchCodeforcesHeatmap(user.codeforcesProfile.username);
    for (const [dateStr, submissions] of Object.entries(cfMap)) {
      if (!submissions) continue;
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) continue;
      await prisma.platformDailyStats.upsert({
        where: {
          userId_platform_date: {
            userId: user.id,
            platform: 'codeforces',
            date: d
          }
        },
        create: {
          userId: user.id,
          platform: 'codeforces',
          date: d,
          submissions
        },
        update: {
          submissions
        }
      });
    }
    console.log(` - Backfilled Codeforces stats.`);
  }

  if (user.codeChefProfile?.username) {
    const ccMap = await PlatformSyncService.fetchCodeChefHeatmap(user.codeChefProfile.username);
    for (const [dateStr, submissions] of Object.entries(ccMap)) {
      if (!submissions) continue;
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) continue;
      await prisma.platformDailyStats.upsert({
        where: {
          userId_platform_date: {
            userId: user.id,
            platform: 'codechef',
            date: d
          }
        },
        create: {
          userId: user.id,
          platform: 'codechef',
          date: d,
          submissions
        },
        update: {
          submissions
        }
      });
    }
    console.log(` - Backfilled CodeChef stats.`);
  }
}

async function main() {
  console.log("Starting backfill process...");
  const users = await prisma.user.findMany({
    include: {
      leetCodeProfile: true,
      codeforcesProfile: true,
      codeChefProfile: true,
    }
  });

  console.log(`Found ${users.length} users.`);

  for (const user of users) {
    try {
      await backfillUser(user);
    } catch (e: any) {
      console.error(`Failed to backfill user ${user.id}:`, e.message);
    }
  }

  console.log("Backfill complete.");
}

main().catch(console.error).finally(() => prisma.$disconnect());

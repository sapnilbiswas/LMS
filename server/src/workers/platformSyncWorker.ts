import { Worker, Queue, Job } from 'bullmq';
import { redis } from '../config/redis';
import { prisma } from '../config/prisma';
import { PlatformSyncService } from '../services/platformSync';

export const platformSyncQueue = new Queue('platform-sync', { connection: redis as any });

export const platformSyncWorker = new Worker('platform-sync', async (job: Job) => {
  const { platform, userId, username } = job.data;
  
  try {
    if (platform === 'leetcode') {
      await PlatformSyncService.syncLeetCodeProfile(userId, username);
    } else if (platform === 'codeforces') {
      await PlatformSyncService.syncCodeforcesProfile(userId, username);
    } else if (platform === 'codechef') {
      await PlatformSyncService.syncCodeChefProfile(userId, username);
    }
    
    // Clear leaderboard cache
    await redis.keys(`leaderboard:${platform}:*`).then(keys => {
      if (keys.length > 0) return redis.del(keys);
    });

  } catch (error: any) {
    console.error(`Failed to sync ${platform} for ${username}:`, error.message);
    throw error;
  }
}, { 
  connection: redis as any,
  concurrency: 5 // Process 5 profiles concurrently to avoid rate limits
});

platformSyncWorker.on('completed', job => {
  console.log(`Sync Job ${job.id} completed for ${job.data.platform}`);
});

platformSyncWorker.on('failed', (job, err) => {
  console.error(`Sync Job ${job?.id} failed for ${job?.data.platform}:`, err.message);
});

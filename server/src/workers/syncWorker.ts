import { Queue, Worker } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { syncExternalProfile } from '../services/externalProfiles/sync.service';

const prisma = new PrismaClient();
const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

export const externalSyncQueue = new Queue('external-profile-sync', { connection: { url: REDIS_URL } });

export const externalSyncWorker = new Worker(
  'external-profile-sync',
  async (job) => {
    console.log('[SyncWorker] Starting external profiles sync...');
    
    const profiles = await prisma.externalProfile.findMany();
    
    let successCount = 0;
    let failCount = 0;

    for (const profile of profiles) {
      try {
        await syncExternalProfile(profile.userId, profile.platform, profile.username);
        successCount++;
        // Add a slight delay to avoid aggressive rate limiting, especially for LeetCode
        await new Promise(res => setTimeout(res, 2000));
      } catch (err: any) {
        console.error(`[SyncWorker] Failed to sync ${profile.platform} for ${profile.username}:`, err.message);
        failCount++;
      }
    }

    console.log(`[SyncWorker] Completed. Success: ${successCount}, Failed: ${failCount}`);
  },
  { connection: { url: REDIS_URL } }
);

// Schedule job every 12 hours
export async function scheduleSyncWorker() {
  await externalSyncQueue.add(
    'sync-all',
    {},
    {
      repeat: {
        pattern: '0 */12 * * *' // Every 12 hours
      }
    }
  );
  console.log('[SyncWorker] Scheduled to run every 12 hours');
}

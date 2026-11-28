import { redis } from '../config/redis';

export interface RedisScanClient {
  scan(cursor: string, ...args: (string | number)[]): Promise<[string, string[]]>;
  unlink?(...keys: string[]): Promise<number>;
  del(...keys: string[]): Promise<number>;
}

/**
 * Non-blocking pattern deletion using Redis SCAN + UNLINK (or DEL fallback).
 * Avoids blocking the Redis single-threaded event loop with O(N) KEYS.
 */
export async function deleteByPattern(client: RedisScanClient, pattern: string): Promise<number> {
  let cursor = '0';
  let totalDeleted = 0;

  do {
    const [nextCursor, keys] = await client.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
    cursor = nextCursor;

    if (keys.length > 0) {
      if (typeof client.unlink === 'function') {
        await client.unlink(...keys);
      } else {
        await client.del(...keys);
      }
      totalDeleted += keys.length;
    }
  } while (cursor !== '0');

  return totalDeleted;
}

export async function invalidateLeaderboardCache(
  collegeId: string | null,
  client: RedisScanClient = redis
): Promise<void> {
  try {
    const pattern = `leaderboard:*:${collegeId || 'public'}:*`;
    await deleteByPattern(client, pattern);
  } catch (err) {
    console.error('Failed to invalidate leaderboard cache:', err);
  }
}

export async function invalidateSubmissionListCache(
  userId: string,
  client: RedisScanClient = redis
): Promise<void> {
  try {
    await deleteByPattern(client, `submissions:list:${userId}:*`);
  } catch (err) {
    console.error('Failed to invalidate submission list cache:', err);
  }
}

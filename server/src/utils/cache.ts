import { redis } from '../config/redis';

export async function invalidateLeaderboardCache(collegeId: string | null) {
  try {
    const pattern = `leaderboard:*:${collegeId || 'public'}:*`;
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch (err) {
    console.error('Failed to invalidate leaderboard cache:', err);
  }
}

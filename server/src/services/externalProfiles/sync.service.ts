import { PrismaClient, ExternalPlatform } from '@prisma/client';
import { fetchLeetCodeProfile } from './leetcode.service';
import { fetchCodeforcesProfile } from './codeforces.service';

const prisma = new PrismaClient();

export async function syncExternalProfile(userId: string, platform: ExternalPlatform, username: string) {
  let profileData: any = null;

  if (platform === 'LEETCODE') {
    profileData = await fetchLeetCodeProfile(username);
  } else if (platform === 'CODEFORCES') {
    profileData = await fetchCodeforcesProfile(username);
  }

  if (!profileData) {
    throw new Error(`Profile not found for ${platform}: ${username}`);
  }

  // Upsert the profile in the database
  const profile = await prisma.externalProfile.upsert({
    where: {
      userId_platform: { userId, platform }
    },
    update: {
      username,
      syncedAt: new Date(),
      rating: profileData.rating,
      maxRating: profileData.maxRating,
      rank: profileData.rank,
      problemsSolved: profileData.problemsSolved,
      easySolved: profileData.easySolved,
      mediumSolved: profileData.mediumSolved,
      hardSolved: profileData.hardSolved,
      contestCount: profileData.contestCount,
      avatarUrl: profileData.avatarUrl,
      country: profileData.country,
    },
    create: {
      userId,
      platform,
      username,
      syncedAt: new Date(),
      rating: profileData.rating,
      maxRating: profileData.maxRating,
      rank: profileData.rank,
      problemsSolved: profileData.problemsSolved,
      easySolved: profileData.easySolved,
      mediumSolved: profileData.mediumSolved,
      hardSolved: profileData.hardSolved,
      contestCount: profileData.contestCount,
      avatarUrl: profileData.avatarUrl,
      country: profileData.country,
    }
  });

  // Also update the User model for quick reference
  if (platform === 'LEETCODE') {
    await prisma.user.update({
      where: { id: userId },
      data: { leetcodeUsername: username }
    });
  } else if (platform === 'CODEFORCES') {
    await prisma.user.update({
      where: { id: userId },
      data: { codeforcesHandle: username }
    });
  }

  return profile;
}

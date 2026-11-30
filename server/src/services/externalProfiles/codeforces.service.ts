import axios from 'axios';

export interface CodeforcesProfile {
  username: string;
  rating?: number;
  maxRating?: number;
  rank?: string;
  avatarUrl?: string;
  country?: string;
  contestCount?: number;
}

export async function fetchCodeforcesProfile(username: string): Promise<CodeforcesProfile | null> {
  try {
    const [infoRes, ratingRes] = await Promise.all([
      axios.get(`https://codeforces.com/api/user.info?handles=${username}`),
      axios.get(`https://codeforces.com/api/user.rating?handle=${username}`).catch(() => ({ data: { result: [] } }))
    ]);

    if (infoRes.data.status !== 'OK' || !infoRes.data.result || infoRes.data.result.length === 0) {
      return null;
    }

    const user = infoRes.data.result[0];
    const ratingHistory = ratingRes.data?.result || [];

    return {
      username: user.handle,
      rating: user.rating,
      maxRating: user.maxRating,
      rank: user.rank,
      avatarUrl: user.avatar,
      country: user.country,
      contestCount: ratingHistory.length
    };
  } catch (error) {
    console.error(`Error fetching Codeforces profile for ${username}:`, error);
    return null;
  }
}

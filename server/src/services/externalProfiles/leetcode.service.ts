import axios from 'axios';

export interface LeetCodeProfile {
  username: string;
  rating?: number;
  rank?: string;
  problemsSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  contestCount: number;
  avatarUrl?: string;
}

export async function fetchLeetCodeProfile(username: string): Promise<LeetCodeProfile | null> {
  const query = `
    query userProfile($username: String!) {
      allQuestionsCount { difficulty count }
      matchedUser(username: $username) {
        username
        profile { userAvatar }
        submitStats: submitStatsGlobal {
          acSubmissionNum { difficulty count }
        }
      }
      userContestRanking(username: $username) {
        rating
        globalRanking
        attendedContestsCount
      }
    }
  `;

  try {
    const response = await axios.post(
      'https://leetcode.com/graphql',
      { query, variables: { username } },
      { headers: { 'Content-Type': 'application/json', 'Referer': 'https://leetcode.com' } }
    );

    const data = response.data?.data;
    if (!data || !data.matchedUser) return null;

    const stats = data.matchedUser.submitStats?.acSubmissionNum || [];
    const getCount = (diff: string) => stats.find((s: any) => s.difficulty === diff)?.count || 0;

    const contestData = data.userContestRanking || {};

    return {
      username: data.matchedUser.username,
      avatarUrl: data.matchedUser.profile?.userAvatar,
      rating: contestData.rating ? Math.round(contestData.rating) : undefined,
      rank: contestData.globalRanking ? String(contestData.globalRanking) : undefined,
      contestCount: contestData.attendedContestsCount || 0,
      problemsSolved: getCount('All'),
      easySolved: getCount('Easy'),
      mediumSolved: getCount('Medium'),
      hardSolved: getCount('Hard')
    };
  } catch (error) {
    console.error(`Error fetching LeetCode profile for ${username}:`, error);
    return null;
  }
}

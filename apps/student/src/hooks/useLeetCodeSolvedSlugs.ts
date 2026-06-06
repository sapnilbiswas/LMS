import { useQuery } from '@tanstack/react-query';
import { api } from '../api/axios';
import axios from 'axios';

export function useLeetCodeSolvedSlugs() {
  const { data: profileData, isLoading: profileLoading } = useQuery({
    queryKey: ['platform-profile', 'leetcode'],
    queryFn: async () => {
      const res = await api.get('/platforms/profiles');
      return res.data.leetcode;
    }
  });

  const leetCodeUsername = profileData?.username;

  const { data: solvedSlugs, isLoading } = useQuery({
    queryKey: ['leetcode-solved', leetCodeUsername],
    queryFn: async () => {
      if (!leetCodeUsername) return [];
      const query = `
        query recentAcSubmissions($username: String!, $limit: Int!) {
          recentAcSubmissionList(username: $username, limit: $limit) {
            titleSlug
          }
        }
      `;
      const res = await axios.post('https://leetcode-1-uh2o.onrender.com/leetcode', {
        query,
        variables: { username: leetCodeUsername, limit: 100 } // Fetch up to 100 recent solved problems to be safe
      });
      return res.data?.data?.recentAcSubmissionList?.map((s: any) => s.titleSlug) || [];
    },
    enabled: !!leetCodeUsername,
    staleTime: 5 * 60 * 1000 // Cache for 5 mins to avoid hitting rate limits
  });

  return { solvedSlugs: solvedSlugs || [], isLoading, isConnected: !!leetCodeUsername, profileLoading };
}

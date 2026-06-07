import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/axios';

export function useCodeforcesSolvedSlugs() {
  const [solvedSet, setSolvedSet] = useState<Set<string>>(new Set());

  // 1. Fetch connected Codeforces profile
  const { data: profiles } = useQuery({
    queryKey: ['platform-profiles', 'v2'],
    queryFn: async () => {
      const res = await api.get('/platforms/profiles');
      return res.data;
    }
  });

  const cfProfile = profiles?.codeforces;
  const cfHandle = cfProfile?.username;

  // 2. Fetch submissions from Codeforces API
  const { data: submissions } = useQuery({
    queryKey: ['codeforces-submissions', cfHandle],
    queryFn: async () => {
      if (!cfHandle) return [];
      const res = await fetch(`https://codeforces.com/api/user.status?handle=${cfHandle}`);
      const data = await res.json();
      if (data.status === 'OK') {
        return data.result;
      }
      return [];
    },
    enabled: !!cfHandle,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000, // 5 mins
  });

  // 3. Build the solved set
  useEffect(() => {
    if (submissions && Array.isArray(submissions)) {
      const newSet = new Set<string>();
      submissions.forEach((sub: any) => {
        if (sub.verdict === 'OK' && sub.problem) {
          const contestId = sub.problem.contestId;
          const index = sub.problem.index;
          if (contestId && index) {
            newSet.add(`${contestId}/${index}`);
          }
        }
      });
      setSolvedSet(newSet);
    }
  }, [submissions]);

  return { solvedSet, isConnected: !!cfHandle };
}

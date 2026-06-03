import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Trophy, ArrowLeft } from 'lucide-react';
import { api } from '../../api/axios';
import { Skeleton } from '../../components/ui/Skeleton';

export function LiveLeaderboard() {
  const { id } = useParams();

  const { data, isLoading } = useQuery({
    queryKey: ['liveLeaderboard', id],
    queryFn: async () => {
      let title = '';
      let scoringMode = 'ICPC'; // default

      // Fetch metadata
      try {
        const contestRes = await api.get(`/contests/${id}/metadata`);
        if (contestRes.data) {
          if (contestRes.data.title) title = contestRes.data.title;
          if (contestRes.data.scoringMode) scoringMode = contestRes.data.scoringMode;
        }
      } catch (e) {
        // Ignore error (user might be terminated, but can still see leaderboard)
      }

      // Fetch leaderboard
      const lbRes = await api.get(`/contests/${id}/leaderboard`);
      const formatted = lbRes.data.map((entry: any, index: number) => {
        let displayScore = entry.score;
        let displayTime = '--';
        
        if (scoringMode === 'ICPC') {
          const solved = Math.ceil(entry.score / 100000);
          const penalty = (solved * 100000) - entry.score;
          displayScore = solved; 
          displayTime = `${penalty}m`; 
        }

        return {
          rank: index + 1,
          user: entry.name || entry.userId,
          score: displayScore,
          time: displayTime
        };
      });

      return { title, leaderboard: formatted };
    }
  });

  const contestTitle = data?.title || '';
  const leaderboard = data?.leaderboard || [];

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
      <div className="p-8 max-w-5xl mx-auto w-full flex flex-col gap-8">
        <header className="flex flex-col gap-4 shrink-0">
          <Link to="/app/contests" className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-body-sm w-fit">
            <ArrowLeft size={16} /> Back to Contests
          </Link>
          <div>
            <h1 className="font-headline-lg font-bold text-on-background mb-2 flex items-center gap-3">
              <Trophy className="text-[#ff9900]" /> Live Leaderboard
            </h1>
            <p className="text-on-surface-variant font-body-md">{contestTitle ? `Contest: ${contestTitle}` : `Contest #${id}`} - Live Rankings</p>
          </div>
        </header>

        <div className="bg-surface border border-outline-variant rounded-xl overflow-hidden">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-surface-container border-b border-outline-variant">
              <tr>
                <th className="px-6 py-4 font-label-caps text-on-surface-variant">Rank</th>
                <th className="px-6 py-4 font-label-caps text-on-surface-variant">User</th>
                <th className="px-6 py-4 font-label-caps text-on-surface-variant">Score</th>
                <th className="px-6 py-4 font-label-caps text-on-surface-variant">Penalty/Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-4"><Skeleton className="h-6 w-12" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-6 w-32" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-6 w-16" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-6 w-16" /></td>
                  </tr>
                ))
              ) : leaderboard.map((entry: any) => (
                <tr key={entry.rank} className="hover:bg-surface-container-lowest transition-colors">
                  <td className="px-6 py-4 font-headline-sm font-bold">
                    {entry.rank === 1 ? <span className="text-[#ff9900]">#1</span> :
                     entry.rank === 2 ? <span className="text-[#c0c0c0]">#2</span> :
                     entry.rank === 3 ? <span className="text-[#cd7f32]">#3</span> :
                     `#${entry.rank}`}
                  </td>
                  <td className="px-6 py-4 font-body-md text-on-surface">{entry.user}</td>
                  <td className="px-6 py-4 font-code-md text-[green]">{entry.score}</td>
                  <td className="px-6 py-4 font-code-sm text-on-surface-variant">{entry.time}</td>
                </tr>
              ))}
              {!isLoading && leaderboard.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-on-surface-variant font-body-md">
                    No participants yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

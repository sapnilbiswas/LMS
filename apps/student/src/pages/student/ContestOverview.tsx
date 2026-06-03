import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Trophy, Play, Bookmark } from 'lucide-react';
import { api } from '../../api/axios';
import { Skeleton } from '../../components/ui/Skeleton';

export function ContestOverview() {
  const { id } = useParams();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['contestOverview', id],
    queryFn: async () => {
      // Fetch contest and leaderboard in parallel
      const [contestRes, lbRes] = await Promise.allSettled([
        api.get(`/contests/${id}?arena=true`),
        api.get(`/contests/${id}/leaderboard`)
      ]);

      if (contestRes.status === 'rejected') {
        throw contestRes.reason;
      }

      const contest = contestRes.value.data;
      let leaderboard = [];

      if (lbRes.status === 'fulfilled') {
        leaderboard = lbRes.value.data.map((entry: any, index: number) => {
          let displayScore = entry.score;
          let displayTime = '--';
          if (contest.scoringMode === 'ICPC') {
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
      }

      return { contest, leaderboard };
    }
  });

  const contest = data?.contest;
  const leaderboard = data?.leaderboard || [];

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
        <div className="p-8 max-w-7xl mx-auto w-full flex flex-col gap-8">
          <Skeleton className="h-20 w-3/4 rounded-xl" />
          <div className="flex flex-col lg:flex-row gap-8 items-start">
            <div className="flex-1 w-full bg-surface border border-outline-variant rounded-xl overflow-hidden p-6 space-y-4">
              <Skeleton className="h-8 w-1/4 mb-4" />
              {[1,2,3].map(i => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
            </div>
            <div className="w-full lg:w-[400px] bg-surface border border-outline-variant rounded-xl overflow-hidden p-6 space-y-4">
               <Skeleton className="h-8 w-1/3 mb-4" />
               {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !contest) {
    return <div className="p-8 text-on-surface">Contest Not Found</div>;
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
      <div className="p-8 max-w-7xl mx-auto w-full flex flex-col gap-8">
        {/* Header */}
        <header className="flex flex-col gap-4 shrink-0 border-b border-outline-variant/30 pb-6">
          <Link to="/app/contests" className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-body-sm w-fit">
            <ArrowLeft size={16} /> Back to Contests
          </Link>
          <div>
            <h1 className="font-headline-lg font-bold text-on-background mb-2">{contest.title}</h1>
            <p className="text-on-surface-variant font-body-md">
              {contest.type === 'ASSIGNMENT' ? 'Assignment Overview' : 'Contest Overview'} - Select a problem to solve or check the live standings.
            </p>
          </div>
        </header>

        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Left Pane: Problems List */}
          <div className="flex-1 w-full bg-surface border border-outline-variant rounded-xl overflow-hidden shadow-sm">
            <div className="p-6 border-b border-outline-variant bg-surface-container-lowest flex justify-between items-center">
              <h2 className="font-headline-sm font-bold text-on-surface">Problems</h2>
              {contest.type === 'ASSIGNMENT' && (
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-primary/10 text-primary uppercase tracking-wider">
                  {contest.scoringMode === 'ICPC' ? 'ICPC Scoring' : 'Partial Scoring'}
                </span>
              )}
            </div>
            <div className="divide-y divide-outline-variant">
              {contest.contestProblems?.map((cp: any, index: number) => {
                const isCompleted = contest.solvedProblemIds?.includes(cp.problem.id) || (contest.problemScores?.[cp.problem.id] >= cp.points && cp.points > 0);
                
                return (
                  <div key={cp.problem.id} className={`p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors border-l-4 ${
                    isCompleted 
                      ? 'border-l-green-500 bg-green-500/5 hover:bg-green-500/10' 
                      : 'border-l-transparent hover:bg-surface-container-lowest'
                  }`}>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-on-surface mb-3">{cp.problem.title}</h3>
                      <div className="flex flex-wrap items-center gap-6 text-sm text-on-surface-variant">
                        <div className="flex flex-col">
                          <span className={`font-semibold ${
                            cp.problem.difficulty === 'EASY' ? 'text-green-500' :
                            cp.problem.difficulty === 'MEDIUM' ? 'text-yellow-500' :
                            'text-red-500'
                          }`}>
                            {cp.problem.difficulty}
                          </span>
                          <span className="text-xs text-outline">Difficulty</span>
                        </div>
                        <div className="w-px h-8 bg-outline-variant hidden md:block"></div>
                        <div className="flex flex-col">
                          <span className="font-semibold text-on-surface">-</span>
                          <span className="text-xs text-outline">Submissions</span>
                        </div>
                        <div className="w-px h-8 bg-outline-variant hidden md:block"></div>
                        <div className="flex flex-col">
                          <span className="font-semibold text-on-surface">{cp.points}</span>
                          <span className="text-xs text-outline">Max Points</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 mt-4 md:mt-0">
                      <button className="text-outline hover:text-on-surface transition-colors">
                        <Bookmark size={20} />
                      </button>
                      <Link 
                        to={`/app/contests/${contest.id}/arena?problemIndex=${index}`}
                        className={`px-6 py-2.5 rounded-full font-bold text-sm transition-colors flex items-center gap-2 ${
                          isCompleted 
                            ? 'bg-green-500 text-white hover:bg-green-600' 
                            : 'bg-primary text-white hover:bg-primary/90'
                        }`}
                      >
                        {isCompleted ? 'Solve Again' : 'Solve'}
                      </Link>
                    </div>
                  </div>
                );
              })}
              {(!contest.contestProblems || contest.contestProblems.length === 0) && (
                <div className="p-8 text-center text-outline">
                  No problems found for this {contest.type === 'ASSIGNMENT' ? 'assignment' : 'contest'}.
                </div>
              )}
            </div>
          </div>

          {/* Right Pane: Leaderboard */}
          <div className="w-full lg:w-[400px] shrink-0 bg-surface border border-outline-variant rounded-xl overflow-hidden shadow-sm sticky top-8">
            <div className="p-6 border-b border-outline-variant bg-surface-container-lowest text-center">
              <h2 className="font-headline-sm font-bold text-on-surface flex items-center justify-center gap-2">
                Leaderboard
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left whitespace-nowrap text-sm">
                <thead className="border-b border-outline-variant">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-[#ef4444]">Rank</th>
                    <th className="px-4 py-3 font-semibold text-[#ef4444]">User</th>
                    <th className="px-4 py-3 font-semibold text-[#ef4444] text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {leaderboard.slice(0, 10).map((entry) => (
                    <tr key={entry.rank} className="hover:bg-surface-container-lowest transition-colors">
                      <td className="px-4 py-3 font-semibold text-on-surface">{entry.rank}</td>
                      <td className="px-4 py-3 font-medium text-on-surface flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold">
                          {entry.user.charAt(0).toUpperCase()}
                        </div>
                        {entry.user}
                      </td>
                      <td className="px-4 py-3 font-mono text-on-surface-variant text-right">{entry.score}</td>
                    </tr>
                  ))}
                  {leaderboard.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-outline">
                        No leaderboard data yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              {leaderboard.length > 10 && (
                <div className="p-4 text-center border-t border-outline-variant">
                  <Link to={`/app/contests/${contest.id}/leaderboard`} className="text-primary hover:underline font-semibold text-sm">
                    View Full Leaderboard
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

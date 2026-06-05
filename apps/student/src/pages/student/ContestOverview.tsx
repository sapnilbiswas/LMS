import { useParams, Link } from 'react-router-dom';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Trophy, Play, Bookmark, AlertCircle } from 'lucide-react';
import { api } from '../../api/axios';
import { Skeleton } from '../../components/ui/Skeleton';

export function ContestOverview() {
  const { id } = useParams();
  const [problemPage, setProblemPage] = useState(1);
  const [leaderboardPage, setLeaderboardPage] = useState(1);

  const { data, isLoading, isError, error } = useQuery({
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
  
  const isGloballyEnded = contest?.endTime ? new Date(contest.endTime).getTime() <= new Date().getTime() : false;

  const ITEMS_PER_PAGE = 10;
  
  const problems = contest?.contestProblems || [];
  const paginatedProblems = problems.slice((problemPage - 1) * ITEMS_PER_PAGE, problemPage * ITEMS_PER_PAGE);
  const totalProblemPages = Math.ceil(problems.length / ITEMS_PER_PAGE);

  const paginatedLeaderboard = leaderboard.slice((leaderboardPage - 1) * ITEMS_PER_PAGE, leaderboardPage * ITEMS_PER_PAGE);
  const totalLeaderboardPages = Math.ceil(leaderboard.length / ITEMS_PER_PAGE);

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

  if (isError) {
    const errObj = error as any;
    const msg = errObj?.response?.data?.error?.message;
    if (errObj?.response?.status === 403 && msg) {
      return (
        <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
          <div className="p-8 max-w-7xl mx-auto w-full flex flex-col gap-8 items-center justify-center min-h-[500px]">
            <AlertCircle size={64} className="text-primary mb-4" />
            <h2 className="text-2xl font-bold text-on-surface mb-2">{msg.includes('submitted') ? 'Contest Completed' : 'Access Denied'}</h2>
            <p className="text-on-surface-variant text-center mb-8">{msg}</p>
            <div className="flex gap-4">
              <Link to={`/app/contests/${id}/leaderboard`} className="px-6 py-2.5 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl transition-colors shadow-sm">
                View Leaderboard
              </Link>
              <Link to="/app/contests" className="px-6 py-2.5 bg-surface-variant hover:bg-surface-container-high text-on-surface font-bold rounded-xl transition-colors">
                Back to Contests
              </Link>
            </div>
          </div>
        </div>
      );
    }
    return <div className="p-8 text-on-surface">Contest Not Found</div>;
  }

  if (!contest) {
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
            <div className="flex items-center gap-4 mb-2">
              <h1 className="font-headline-lg font-bold text-on-background">{contest.title}</h1>
              {isGloballyEnded && (
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-500 text-xs font-bold border border-blue-500/20">
                  <AlertCircle size={14} /> Practice Mode
                </span>
              )}
            </div>
            <p className="text-on-surface-variant font-body-md">
              {contest.type === 'ASSIGNMENT' ? 'Assignment Overview' : 'Contest Overview'} - Select a problem to solve or check the live standings.
            </p>
            {isGloballyEnded && (
              <p className="text-sm text-blue-500 font-medium mt-2 flex items-center gap-2">
                This {contest.type === 'ASSIGNMENT' ? 'assignment' : 'contest'} has ended. You can still solve problems for practice, but your score and ranking will not change.
              </p>
            )}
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
              {paginatedProblems.map((cp: any, index: number) => {
                const absoluteIndex = (problemPage - 1) * ITEMS_PER_PAGE + index;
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
                      <Link 
                        to={`/app/contests/${contest.id}/arena?problemIndex=${absoluteIndex}`}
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
            {totalProblemPages > 1 && (
              <div className="p-4 flex items-center justify-between border-t border-outline-variant bg-surface-container-lowest">
                <button 
                  onClick={() => setProblemPage(p => Math.max(1, p - 1))}
                  disabled={problemPage === 1}
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-surface disabled:opacity-50 text-on-surface hover:bg-surface-variant transition-colors border border-outline-variant"
                >
                  Previous
                </button>
                <span className="text-sm text-on-surface-variant font-medium">Page {problemPage} of {totalProblemPages}</span>
                <button 
                  onClick={() => setProblemPage(p => Math.min(totalProblemPages, p + 1))}
                  disabled={problemPage === totalProblemPages}
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-surface disabled:opacity-50 text-on-surface hover:bg-surface-variant transition-colors border border-outline-variant"
                >
                  Next
                </button>
              </div>
            )}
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
                  {paginatedLeaderboard.map((entry) => (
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
              {totalLeaderboardPages > 1 && (
                <div className="p-4 flex flex-col gap-3 border-t border-outline-variant bg-surface-container-lowest">
                  <div className="flex items-center justify-between">
                    <button 
                      onClick={() => setLeaderboardPage(p => Math.max(1, p - 1))}
                      disabled={leaderboardPage === 1}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-surface disabled:opacity-50 text-on-surface hover:bg-surface-variant transition-colors border border-outline-variant"
                    >
                      Prev
                    </button>
                    <span className="text-xs text-on-surface-variant font-medium">Page {leaderboardPage} of {totalLeaderboardPages}</span>
                    <button 
                      onClick={() => setLeaderboardPage(p => Math.min(totalLeaderboardPages, p + 1))}
                      disabled={leaderboardPage === totalLeaderboardPages}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-surface disabled:opacity-50 text-on-surface hover:bg-surface-variant transition-colors border border-outline-variant"
                    >
                      Next
                    </button>
                  </div>
                  <Link to={`/app/contests/${contest.id}/leaderboard`} className="text-primary hover:underline font-semibold text-xs text-center block w-full mt-1">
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

import { useState } from 'react';
import { api } from '../../api/axios';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trophy, Calendar, Play, ChevronLeft, ChevronRight, Filter, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Skeleton } from '../../components/ui/Skeleton';
import { UpcomingContests } from './UpcomingContests';


export function StudentContests() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState<'active' | 'upcoming' | 'completed' | 'external'>('active');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'CONTEST' | 'ASSIGNMENT'>('ALL');


  const { data, isLoading } = useQuery({
    queryKey: ['studentContests', page],
    queryFn: async () => {
      const res = await api.get(`/contests?page=${page}`);
      return res.data;
    }
  });

  const registerMutation = useMutation({
    mutationFn: async (contestId: string) => {
      await api.post(`/contests/${contestId}/register`, { contestId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentContests'] });
    },
    onError: (err: any) => {
      alert(err.response?.data?.error?.message || 'Failed to register');
    }
  });

  const contests = data?.data || [];
  const totalPages = data?.meta?.totalPages || 1;

  const activeContests = contests.filter((c: any) => c.status === 'ACTIVE');
  const upcomingContests = contests.filter((c: any) => c.status === 'UPCOMING');
  const completedContests = contests.filter((c: any) => c.status === 'ENDED');

  // Filter based on type selection
  const filteredActive = activeContests.filter((c: any) => typeFilter === 'ALL' || c.type === typeFilter);
  const filteredUpcoming = upcomingContests.filter((c: any) => typeFilter === 'ALL' || c.type === typeFilter);
  const filteredCompleted = completedContests.filter((c: any) => typeFilter === 'ALL' || c.type === typeFilter);

  const renderContestGrid = (contestList: any[]) => (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mt-4 w-full animate-fadeIn">
      {contestList.map((contest) => (
        <div key={contest.id} className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col hover:border-primary transition-all duration-300 hover:shadow-md">
          <div className="flex justify-between items-start mb-4">
            <div className="flex gap-2">
              <span className={`inline-flex items-center px-2 py-1 rounded font-label-caps text-[10px] ${
                contest.status === 'ACTIVE' ? 'bg-[green]/10 text-[green]' :
                contest.status === 'UPCOMING' ? 'bg-primary-container/30 text-primary' :
                'bg-surface-variant text-on-surface-variant'
              }`}>
                {contest.status}
              </span>
              <span className={`inline-flex items-center px-2 py-1 rounded font-label-caps text-[10px] ${
                contest.type === 'ASSIGNMENT' ? 'bg-purple-500/20 text-purple-400' : 'bg-orange-500/20 text-orange-400'
              }`}>
                {contest.type}
              </span>
            </div>
          </div>
          
          <h3 className="font-headline-sm font-bold text-on-surface mb-2">{contest.title}</h3>
          <div className="flex items-center gap-2 text-on-surface-variant font-body-sm mb-6">
            <Calendar size={14} />
            {new Date(contest.startTime).toLocaleString()}
          </div>

          <div className="mt-auto pt-4 border-t border-outline-variant flex gap-3">
            {contest.status === 'ACTIVE' ? (
              contest.isRegistered ? (
                contest.isSubmitted || contest.isTerminated ? (
                  <>
                    <div className="flex-1 flex items-center justify-center py-2 bg-[green]/20 border border-[green]/50 text-[green] rounded-lg font-body-sm font-bold opacity-80 cursor-default">
                      Submitted
                    </div>
                    <Link 
                      to={`/app/contests/${contest.id}/leaderboard`}
                      className="px-4 text-center py-2 bg-surface-variant text-on-surface hover:bg-surface-container-high rounded-lg font-body-sm font-semibold transition-colors flex items-center justify-center"
                      title="View Results"
                    >
                      <Trophy size={16} />
                    </Link>
                  </>
                ) : (
                  <>
                    <Link 
                      to={contest.type === 'ASSIGNMENT' ? `/app/contests/${contest.id}/overview` : `/app/contests/${contest.id}/arena`}
                      className="flex-1 text-center py-2 bg-primary text-on-primary hover:bg-primary/90 rounded-lg font-body-sm font-bold transition-colors flex items-center justify-center gap-2"
                    >
                      <Play size={16} /> {contest.type === 'ASSIGNMENT' ? 'Solve Assignment' : 'Enter Arena'}
                    </Link>
                    {contest.type === 'ASSIGNMENT' && (
                      <Link 
                        to={`/app/contests/${contest.id}/leaderboard`}
                        className="px-4 text-center py-2 bg-surface-variant text-on-surface hover:bg-surface-container-high rounded-lg font-body-sm font-semibold transition-colors flex items-center justify-center"
                        title="View Leaderboard"
                      >
                        <Trophy size={16} />
                      </Link>
                    )}
                  </>
                )
              ) : (
                <button 
                  onClick={() => registerMutation.mutate(contest.id)}
                  disabled={registerMutation.isPending && registerMutation.variables === contest.id}
                  className="flex-1 text-center py-2 bg-primary text-on-primary hover:bg-primary/90 rounded-lg font-body-sm font-bold transition-colors disabled:opacity-50"
                >
                  {registerMutation.isPending && registerMutation.variables === contest.id ? 'Registering...' : 'Register to Enter'}
                </button>
              )
            ) : contest.status === 'UPCOMING' ? (
              contest.isRegistered ? (
                <button disabled className="flex-1 text-center py-2 bg-[green]/20 text-[green] cursor-not-allowed rounded-lg font-body-sm font-bold border border-[green]/30">
                  Registered ✓
                </button>
              ) : (
                <button 
                  onClick={() => registerMutation.mutate(contest.id)}
                  disabled={registerMutation.isPending && registerMutation.variables === contest.id}
                  className="flex-1 text-center py-2 bg-primary text-on-primary hover:bg-primary/90 rounded-lg font-body-sm font-bold transition-colors disabled:opacity-50"
                >
                  {registerMutation.isPending && registerMutation.variables === contest.id ? 'Registering...' : 'Register'}
                </button>
              )
            ) : (
              <Link 
                to={`/app/contests/${contest.id}/overview`}
                className="flex-1 text-center py-2 bg-surface-variant text-on-surface hover:bg-surface-container-high rounded-lg font-body-sm font-semibold transition-colors"
              >
                View Results
              </Link>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  const noActiveOrUpcoming = activeContests.length === 0 && upcomingContests.length === 0;

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
      <div className="p-8 max-w-7xl mx-auto w-full flex flex-col gap-6">
        <header className="flex justify-between items-end shrink-0">
          <div>
            <h1 className="font-headline-lg font-bold text-on-background mb-2 flex items-center gap-2">
              <Trophy className="text-primary" /> Contests
            </h1>
            <p className="text-on-surface-variant font-body-md">Compete against peers and climb the global leaderboard.</p>
          </div>
        </header>

        {/* Tab Buttons Upside & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-4">
          <div className="flex flex-wrap gap-3">
            <button 
              onClick={() => setActiveTab('active')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 border ${
                activeTab === 'active' 
                  ? 'bg-[green]/10 text-[green] border-[green]/30 shadow-sm font-bold' 
                  : 'bg-surface hover:bg-surface-container border-outline-variant text-on-surface-variant'
              }`}
            >
              <Play size={16} />
              <span>Active</span>
              <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${activeTab === 'active' ? 'bg-[green]/20' : 'bg-surface-variant text-on-surface-variant'}`}>
                {activeContests.length}
              </span>
            </button>

            <button 
              onClick={() => setActiveTab('upcoming')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 border ${
                activeTab === 'upcoming' 
                  ? 'bg-primary-container/30 text-primary border-primary shadow-sm font-bold' 
                  : 'bg-surface hover:bg-surface-container border-outline-variant text-on-surface-variant'
              }`}
            >
              <Calendar size={16} />
              <span>Upcoming</span>
              <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${activeTab === 'upcoming' ? 'bg-primary-container/50' : 'bg-surface-variant text-on-surface-variant'}`}>
                {upcomingContests.length}
              </span>
            </button>

            <button 
              onClick={() => setActiveTab('completed')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 border ${
                activeTab === 'completed' 
                  ? 'bg-surface-variant text-on-surface border-outline-variant shadow-sm font-bold' 
                  : 'bg-surface hover:bg-surface-container border-outline-variant text-on-surface-variant'
              }`}
            >
              <Trophy size={16} />
              <span>Completed</span>
              <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${activeTab === 'completed' ? 'bg-background' : 'bg-surface-variant text-on-surface-variant'}`}>
                {completedContests.length}
              </span>
            </button>

            <button 
              onClick={() => setActiveTab('external')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 border ${
                activeTab === 'external' 
                  ? 'bg-primary-container/30 text-primary border-primary shadow-sm font-bold' 
                  : 'bg-surface hover:bg-surface-container border-outline-variant text-on-surface-variant'
              }`}
            >
              <Globe size={16} />
              <span>External Platforms</span>
            </button>
          </div>

          {/* Type Filter Option */}
          {activeTab !== 'external' && (
            <div className="flex items-center gap-2 bg-surface border border-outline-variant rounded-lg px-3 py-1.5">
              <Filter size={14} className="text-on-surface-variant" />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="bg-transparent text-xs font-semibold text-on-surface focus:outline-none cursor-pointer pr-2"
              >
                <option value="ALL">All Types</option>
                <option value="CONTEST">Contests</option>
                <option value="ASSIGNMENT">Assignments</option>
              </select>
            </div>
          )}
        </div>


        {isLoading ? (
          <div className="w-full py-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mt-4 w-full">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="h-48 bg-surface-container-low rounded-xl border border-outline-variant animate-pulse p-6">
                  <Skeleton className="h-6 w-1/3 mb-4" />
                  <Skeleton className="h-6 w-2/3 mb-6" />
                  <Skeleton className="h-4 w-1/2 mb-8" />
                  <Skeleton className="h-10 w-full rounded-lg mt-auto" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col">
            {activeTab === 'active' && activeContests.length === 0 ? (
              <div className="bg-surface border border-dashed border-outline-variant rounded-xl p-10 text-center flex flex-col items-center justify-center gap-3 my-8">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Play size={24} />
                </div>
                <h3 className="font-headline-sm font-bold text-on-surface">No Active Contests</h3>
                <p className="text-on-surface-variant font-body-sm max-w-md">There are no active contests or assignments at the moment. Check the upcoming tab or check back soon!</p>
              </div>
            ) : (
              <div className="w-full py-4">
                {activeTab === 'active' && (
                  filteredActive.length > 0 ? (
                    renderContestGrid(filteredActive)
                  ) : (
                    <div className="text-center text-on-surface-variant py-12 border border-dashed border-outline-variant rounded-xl bg-surface">
                      No active {typeFilter === 'ALL' ? 'contests or assignments' : typeFilter.toLowerCase() + 's'} at the moment.
                    </div>
                  )
                )}

                {activeTab === 'upcoming' && (
                  <UpcomingContests
                    upcomingContests={filteredUpcoming}
                    renderContestGrid={renderContestGrid}
                    typeFilter={typeFilter}
                  />
                )}

                {activeTab === 'external' && (
                  <UpcomingContests
                    upcomingContests={[]}
                    renderContestGrid={renderContestGrid}
                    typeFilter={typeFilter}
                    forceExternal
                  />
                )}

                {activeTab === 'completed' && (
                  filteredCompleted.length > 0 ? (
                    renderContestGrid(filteredCompleted)
                  ) : (
                    <div className="text-center text-on-surface-variant py-12 border border-dashed border-outline-variant rounded-xl bg-surface">
                      No completed {typeFilter === 'ALL' ? 'contests or assignments' : typeFilter.toLowerCase() + 's'} found.
                    </div>
                  )
                )}
              </div>

            )}
          </div>
        )}

        {activeTab !== 'external' && totalPages > 1 && (

          <div className="mt-4 flex items-center justify-between bg-surface border border-outline-variant p-4 rounded-xl">
            <p className="text-sm text-on-surface-variant">
              Page <span className="font-bold text-on-surface">{page}</span> of <span className="font-bold text-on-surface">{totalPages}</span>
            </p>
            <div className="flex gap-2">
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded-lg bg-surface-variant text-on-surface disabled:opacity-50 hover:bg-surface-container-high transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <button 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-2 rounded-lg bg-surface-variant text-on-surface disabled:opacity-50 hover:bg-surface-container-high transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

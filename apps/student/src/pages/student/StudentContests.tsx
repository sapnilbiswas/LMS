import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Trophy, Calendar, Play, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function StudentContests() {
  const [contests, setContests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [registering, setRegistering] = useState<string | null>(null);

  useEffect(() => {
    fetchContests(page);
  }, [page]);

  const fetchContests = async (pageNum: number) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/contests?page=${pageNum}`);
      setContests(data.data || []);
      if (data.meta) {
        setTotalPages(data.meta.totalPages);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (contestId: string) => {
    setRegistering(contestId);
    try {
      await api.post(`/contests/${contestId}/register`);
      // Optimistic update
      setContests(prev => prev.map(c => 
        c.id === contestId ? { ...c, isRegistered: true } : c
      ));
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.error?.message || 'Failed to register');
    } finally {
      setRegistering(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
      <div className="p-8 max-w-7xl mx-auto w-full flex flex-col gap-8">
        <header className="flex justify-between items-end shrink-0">
          <div>
            <h1 className="font-headline-lg font-bold text-on-background mb-2 flex items-center gap-2">
              <Trophy className="text-primary" /> Contests
            </h1>
            <p className="text-on-surface-variant font-body-md">Compete against peers and climb the global leaderboard.</p>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {contests.map((contest) => (
            <div key={contest.id} className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col hover:border-primary transition-colors">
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

              <div className="mt-auto pt-4 border-t border-outline-variant/50 flex gap-3">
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
                          to={`/app/contests/${contest.id}/arena`}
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
                      onClick={() => handleRegister(contest.id)}
                      disabled={registering === contest.id}
                      className="flex-1 text-center py-2 bg-primary text-on-primary hover:bg-primary/90 rounded-lg font-body-sm font-bold transition-colors disabled:opacity-50"
                    >
                      {registering === contest.id ? 'Registering...' : 'Register to Enter'}
                    </button>
                  )
                ) : contest.status === 'UPCOMING' ? (
                  contest.isRegistered ? (
                    <button disabled className="flex-1 text-center py-2 bg-[green]/20 text-[green] cursor-not-allowed rounded-lg font-body-sm font-bold border border-[green]/30">
                      Registered ✓
                    </button>
                  ) : (
                    <button 
                      onClick={() => handleRegister(contest.id)}
                      disabled={registering === contest.id}
                      className="flex-1 text-center py-2 bg-primary text-on-primary hover:bg-primary/90 rounded-lg font-body-sm font-bold transition-colors disabled:opacity-50"
                    >
                      {registering === contest.id ? 'Registering...' : 'Register'}
                    </button>
                  )
                ) : (
                  <Link 
                    to={`/app/contests/${contest.id}/leaderboard`}
                    className="flex-1 text-center py-2 bg-surface-variant text-on-surface hover:bg-surface-container-high rounded-lg font-body-sm font-semibold transition-colors"
                  >
                    View Results
                  </Link>
                )}
              </div>
            </div>
          ))}
          {contests.length === 0 && !loading && (
            <div className="col-span-full py-12 text-center text-on-surface-variant border border-dashed border-outline-variant rounded-xl bg-surface">
              No contests found. Check back later!
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-between bg-surface border border-outline-variant p-4 rounded-xl">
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

import { useState, useEffect, useMemo } from 'react';
import { api } from '../../api/axios';
import { Trophy, Award, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { Loader } from '../../components/ui/Loader';

export function GlobalLeaderboard() {
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const limit = 10;

  useEffect(() => {
    async function loadLeaderboard() {
      try {
        const { data } = await api.get('/admin/leaderboard');
        setLeaderboard(data.data || []);
      } catch (err) {
        console.error('Failed to load global admin leaderboard', err);
      } finally {
        setLoading(false);
      }
    }
    loadLeaderboard();
  }, []);

  const filteredLeaderboard = leaderboard.filter(entry => 
    (entry.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (entry.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredLeaderboard.length / limit) || 1;
  
  const paginatedData = useMemo(() => {
    const start = (page - 1) * limit;
    return filteredLeaderboard.slice(start, start + limit);
  }, [filteredLeaderboard, page, limit]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-y-auto w-full">
        <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-8 relative h-full">
          <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 bg-surface-container-low border border-outline-variant p-6 rounded-2xl shadow-sm animate-pulse">
            <div>
              <div className="h-8 w-64 bg-surface-container-highest rounded mb-2"></div>
              <div className="h-4 w-96 bg-surface-container-highest rounded max-w-full"></div>
            </div>
            <div className="h-12 w-72 bg-surface-container-highest rounded-xl"></div>
          </header>

          <div className="grid grid-cols-3 gap-6 items-end max-w-4xl mx-auto w-full pt-8 pb-4 animate-pulse">
            <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-6 flex flex-col items-center gap-4 h-64 justify-center order-1">
              <div className="w-16 h-16 rounded-full bg-surface-container-highest"></div>
              <div className="h-4 w-24 bg-surface-container-highest rounded"></div>
              <div className="h-3 w-32 bg-surface-container-highest rounded"></div>
              <div className="h-8 w-12 bg-surface-container-highest rounded mt-4"></div>
            </div>
            <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-6 flex flex-col items-center gap-4 h-80 justify-center shadow-2xl z-10 order-2 relative border-t-4 border-t-yellow-400">
              <div className="w-20 h-20 rounded-full bg-surface-container-highest"></div>
              <div className="h-5 w-28 bg-surface-container-highest rounded"></div>
              <div className="h-3 w-36 bg-surface-container-highest rounded"></div>
              <div className="h-10 w-16 bg-surface-container-highest rounded mt-4"></div>
            </div>
            <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-6 flex flex-col items-center gap-4 h-56 justify-center order-3">
              <div className="w-16 h-16 rounded-full bg-surface-container-highest"></div>
              <div className="h-4 w-24 bg-surface-container-highest rounded"></div>
              <div className="h-3 w-32 bg-surface-container-highest rounded"></div>
              <div className="h-8 w-12 bg-surface-container-highest rounded mt-4"></div>
            </div>
          </div>

          <div className="flex-1 bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden shadow-sm flex flex-col animate-pulse">
            <div className="overflow-x-auto">
              <table className="w-full text-left whitespace-nowrap">
                <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant">
                  <tr>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <th key={i} className="px-6 py-4"><div className="h-4 w-20 bg-surface-container-highest rounded"></div></th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <tr key={i}>
                      <td className="px-6 py-4"><div className="h-6 w-8 bg-surface-container-highest rounded"></div></td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-surface-container-highest"></div>
                          <div>
                            <div className="h-4 w-32 bg-surface-container-highest rounded mb-1.5"></div>
                            <div className="h-3 w-40 bg-surface-container-highest rounded"></div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4"><div className="h-6 w-16 bg-surface-container-highest rounded-full"></div></td>
                      <td className="px-6 py-4"><div className="h-4 w-12 bg-surface-container-highest rounded"></div></td>
                      <td className="px-6 py-4 text-right"><div className="h-4 w-8 bg-surface-container-highest rounded ml-auto"></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }





  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto w-full">
      <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-8 relative h-full">
        
        {/* Header section */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 bg-surface-container-low border border-outline-variant  p-6 rounded-2xl shadow-sm">
          <div>
            <h1 className="font-headline-lg font-extrabold mb-2 flex items-center gap-3 text-on-surface">
              <Trophy className="text-tertiary w-8 h-8" /> Student Performance Rankings
            </h1>
            <p className="text-on-surface-variant font-body-md">
              College wide standings based on total unique programming tasks resolved by student developers.
            </p>
          </div>

          {/* Search bar */}
          <div className="relative">
            <span className="absolute inset-y-0 left-4 flex items-center text-on-surface-variant">
              <Search size={18} />
            </span>
            <input 
              type="text" 
              placeholder="Search student..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-surface-container-lowest border border-outline-variant text-on-surface rounded-xl py-3 pl-11 pr-4 w-72 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-semibold shadow-sm"
            />
          </div>
        </header>

        {/* Podium for Top 3 */}
        {filteredLeaderboard.length >= 3 && searchTerm === '' && (
          <div className="grid grid-cols-3 gap-6 items-end max-w-4xl mx-auto w-full pt-8 pb-4">
            
            {/* Rank 2 */}
            <div className="bg-surface-container-low  border border-outline-variant rounded-2xl p-6 flex flex-col items-center gap-4 h-64 justify-center hover:border-outline-variant hover:bg-surface-container-low transition-all shadow-lg order-1 relative group">
              <div className="absolute inset-0 bg-gradient-to-t from-slate-400/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative">
                <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-slate-400 to-slate-200 text-black font-black flex items-center justify-center text-xl shadow-md border border-outline-variant uppercase">
                  {filteredLeaderboard[1].name?.substring(0, 2) || 'U'}
                </div>
                <div className="absolute -bottom-2 -right-2 bg-gradient-to-tr from-slate-400 to-slate-200 text-black w-7 h-7 rounded-full flex items-center justify-center font-black text-xs border border-surface">
                  2
                </div>
              </div>
              <div className="text-center">
                <h4 className="font-extrabold text-sm truncate max-w-[130px]">{filteredLeaderboard[1].name}</h4>
                <p className="text-[10px] text-on-surface-variant font-semibold truncate max-w-[130px]">{filteredLeaderboard[1].email}</p>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-2xl font-black text-on-surface-variant">{filteredLeaderboard[1].solvedCount}</span>
                <span className="text-[9px] text-on-surface-variant font-bold uppercase tracking-wider">Solved</span>
              </div>
            </div>

            {/* Rank 1 */}
            <div className="bg-surface-container-low  border border-amber-500/30 rounded-2xl p-6 flex flex-col items-center gap-4 h-72 justify-center hover:border-amber-500/50 hover:bg-surface-container-low transition-all shadow-2xl order-2 transform -translate-y-4 relative group">
              <div className="absolute inset-0 bg-gradient-to-t from-amber-500/10 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative">
                <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 text-black font-black flex items-center justify-center text-2xl shadow-md border-2 border-amber-500/20 uppercase">
                  {filteredLeaderboard[0].name?.substring(0, 2) || 'U'}
                </div>
                <div className="absolute -bottom-2 -right-2 bg-gradient-to-tr from-amber-500 to-yellow-300 text-black w-8 h-8 rounded-full flex items-center justify-center font-black text-sm border border-surface">
                  1
                </div>
              </div>
              <div className="text-center">
                <h4 className="font-black text-base truncate max-w-[150px]">{filteredLeaderboard[0].name}</h4>
                <p className="text-xs text-on-surface-variant font-medium truncate max-w-[150px]">{filteredLeaderboard[0].email}</p>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-3xl font-black text-amber-500">{filteredLeaderboard[0].solvedCount}</span>
                <span className="text-[10px] text-amber-500 font-black uppercase tracking-widest flex items-center gap-1">
                  <Award size={12} /> Rank #1
                </span>
              </div>
            </div>

            {/* Rank 3 */}
            <div className="bg-surface-container-low  border border-outline-variant rounded-2xl p-6 flex flex-col items-center gap-4 h-60 justify-center hover:border-outline-variant hover:bg-surface-container-low transition-all shadow-lg order-3 relative group">
              <div className="absolute inset-0 bg-gradient-to-t from-amber-700/5 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative">
                <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-amber-800 to-amber-600 text-white font-black flex items-center justify-center text-lg shadow-md border border-outline-variant uppercase">
                  {filteredLeaderboard[2].name?.substring(0, 2) || 'U'}
                </div>
                <div className="absolute -bottom-2 -right-2 bg-gradient-to-tr from-amber-800 to-amber-600 text-white w-7 h-7 rounded-full flex items-center justify-center font-black text-xs border border-surface">
                  3
                </div>
              </div>
              <div className="text-center">
                <h4 className="font-extrabold text-sm truncate max-w-[120px]">{filteredLeaderboard[2].name}</h4>
                <p className="text-[10px] text-on-surface-variant font-semibold truncate max-w-[120px]">{filteredLeaderboard[2].email}</p>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-2xl font-black text-amber-800">{filteredLeaderboard[2].solvedCount}</span>
                <span className="text-[9px] text-on-surface-variant font-bold uppercase tracking-wider">Solved</span>
              </div>
            </div>

          </div>
        )}

        {/* Leaderboard Table */}
        <div className="bg-surface-container-low  border border-outline-variant rounded-2xl overflow-hidden shadow-sm flex-1 flex flex-col">
          <div className="flex-1 overflow-auto scrollbar-thin">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-surface-container  border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-5 text-xs font-bold text-on-surface-variant uppercase tracking-widest w-24 text-center">Rank</th>
                  <th className="px-6 py-5 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Student Developer</th>
                  <th className="px-6 py-5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center">Tasks Resolved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {paginatedData.map((entry, index) => {
                  const rank = (page - 1) * limit + index + 1;
                  return (
                    <tr key={entry.userId} className="hover:bg-surface-variant transition-colors">
                      <td className="px-6 py-5 font-black text-lg text-center">
                      {rank === 1 ? <span className="text-amber-500">#1</span> :
                       rank === 2 ? <span className="text-slate-400">#2</span> :
                       rank === 3 ? <span className="text-amber-700">#3</span> :
                       <span className="text-on-surface-variant">#{rank}</span>}
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-secondary-container flex items-center justify-center font-bold text-on-secondary-container text-sm uppercase">
                          {entry.name?.substring(0, 2) || 'U'}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-extrabold text-sm truncate max-w-[280px]">{entry.name}</span>
                          <span className="text-xs text-on-surface-variant font-medium truncate max-w-[280px]">{entry.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <span className={`inline-flex items-center gap-1.5 font-mono font-black text-base px-3.5 py-1.5 rounded-xl ${
                        rank === 1 ? 'bg-amber-500/10 text-amber-500' :
                        rank === 2 ? 'bg-slate-400/10 text-slate-400' :
                        rank === 3 ? 'bg-amber-700/10 text-amber-700' :
                        'bg-secondary-container text-on-secondary-container'
                      }`}>
                        {entry.solvedCount}
                      </span>
                    </td>
                  </tr>
                );
              })}
              
              {filteredLeaderboard.length === 0 && !loading && (
                <tr>
                  <td colSpan={3} className="py-16 text-center text-on-surface-variant border-none font-bold">
                    No coders found in this institution.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Controls */}
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex items-center justify-between shrink-0 shadow-sm mt-4">
          <span className="text-sm font-semibold text-on-surface-variant">
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="flex items-center justify-center p-2 rounded-lg bg-surface hover:bg-surface-container-high transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-outline-variant"
            >
              <ChevronLeft size={18} className="text-on-surface" />
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="flex items-center justify-center p-2 rounded-lg bg-surface hover:bg-surface-container-high transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-outline-variant"
            >
              <ChevronRight size={18} className="text-on-surface" />
            </button>
          </div>
        </div>
        
        </div>

      </div>
    </div>
  );
}

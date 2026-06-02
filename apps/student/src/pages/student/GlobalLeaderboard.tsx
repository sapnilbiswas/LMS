import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Trophy, Award, Search, Users, ChevronLeft, ChevronRight } from 'lucide-react';
import { Loader } from '../../components/ui/Loader';

export function GlobalLeaderboard() {
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  useEffect(() => {
    async function loadLeaderboard() {
      try {
        setLoading(true);
        const { data } = await api.get(`/leaderboard?page=${page}&limit=${limit}`);
        setLeaderboard(data?.data || []);
        setTotalPages(data?.meta?.totalPages || 1);
      } catch (err) {
        console.error('Failed to load global leaderboard', err);
      } finally {
        setLoading(false);
      }
    }
    loadLeaderboard();
  }, [page]);

  const filteredLeaderboard = leaderboard.filter(entry => 
    entry.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    entry.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full text-on-background">
      <div className="p-8 max-w-5xl mx-auto w-full flex flex-col gap-8">
        
        {/* Header section */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-on-background mb-2 flex items-center gap-3">
              <Trophy className="text-primary w-8 h-8" /> Institution Leaderboard
            </h1>
            <p className="text-on-surface-variant font-medium text-sm">
              Rankings of students who have solved the highest number of problems.
            </p>
          </div>

          {/* Search bar */}
          <div className="relative">
            <span className="absolute inset-y-0 left-3 flex items-center text-outline">
              <Search size={16} />
            </span>
            <input 
              type="text" 
              placeholder="Search student..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-surface-container-low border border-outline-variant text-on-surface-variant rounded-xl py-2.5 pl-9 pr-4 text-xs w-64 focus:outline-none focus:border-[#00d8ff]/50 transition-all font-semibold"
            />
          </div>
        </header>

        {/* Podium for Top 3 */}
        {loading ? (
          <div className="grid grid-cols-3 gap-6 items-end max-w-3xl mx-auto w-full pt-8 pb-4">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl p-6 flex flex-col items-center gap-4 h-64 justify-center order-1 animate-pulse">
              <div className="w-16 h-16 rounded-full bg-surface-container-highest"></div>
              <div className="h-4 bg-surface-container-highest rounded w-24"></div>
              <div className="h-3 bg-surface-container-highest rounded w-32 mt-[-8px]"></div>
              <div className="h-8 bg-surface-container-highest rounded w-12 mt-2"></div>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl p-6 flex flex-col items-center gap-4 h-76 justify-center order-2 transform -translate-y-4 animate-pulse">
              <div className="w-20 h-20 rounded-full bg-surface-container-highest"></div>
              <div className="h-5 bg-surface-container-highest rounded w-28"></div>
              <div className="h-3 bg-surface-container-highest rounded w-36 mt-[-8px]"></div>
              <div className="h-10 bg-surface-container-highest rounded w-16 mt-2"></div>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl p-6 flex flex-col items-center gap-4 h-56 justify-center order-3 animate-pulse">
              <div className="w-16 h-16 rounded-full bg-surface-container-highest"></div>
              <div className="h-4 bg-surface-container-highest rounded w-24"></div>
              <div className="h-3 bg-surface-container-highest rounded w-32 mt-[-8px]"></div>
              <div className="h-8 bg-surface-container-highest rounded w-12 mt-2"></div>
            </div>
          </div>
        ) : filteredLeaderboard.length >= 3 && searchTerm === '' && (
          <div className="grid grid-cols-3 gap-6 items-end max-w-3xl mx-auto w-full pt-8 pb-4">
            
            {/* Rank 2 */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl p-6 flex flex-col items-center gap-4 h-64 justify-center hover:border-[#cbd5e1] hover:shadow-[0_0_20px_rgba(203,213,225,0.15)] hover:-translate-y-2 transition-all duration-300 order-1 relative group cursor-default">
              <div className="relative transform group-hover:scale-110 transition-transform duration-300">
                {filteredLeaderboard[1].avatarUrl ? (
                  <img src={filteredLeaderboard[1].avatarUrl} alt="Avatar" className="w-16 h-16 rounded-full object-cover shadow-md border-2 border-[#cbd5e1]/30" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#94a3b8] to-[#cbd5e1] text-black font-black flex items-center justify-center text-xl shadow-md border-2 border-white/10 uppercase">
                    {filteredLeaderboard[1].name.substring(0, 2)}
                  </div>
                )}
                <div className="absolute -bottom-2 -right-2 bg-gradient-to-tr from-[#94a3b8] to-[#cbd5e1] text-black w-7 h-7 rounded-full flex items-center justify-center font-black text-xs border border-outline shadow-lg">
                  2
                </div>
              </div>
              <div className="text-center mt-2">
                <h4 className="font-extrabold text-sm text-on-background truncate max-w-[130px] group-hover:text-[#cbd5e1] transition-colors">{filteredLeaderboard[1].name}</h4>
                <p className="text-[10px] text-outline font-semibold truncate max-w-[130px]">{filteredLeaderboard[1].email}</p>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-2xl font-black text-[#cbd5e1]">{filteredLeaderboard[1].solvedCount}</span>
                <span className="text-[9px] text-outline font-bold uppercase tracking-wider">Solved</span>
              </div>
            </div>

            {/* Rank 1 */}
            <div className="bg-surface-container-lowest border border-[#fbbf24]/50 rounded-3xl p-6 flex flex-col items-center gap-4 h-76 justify-center hover:border-[#fbbf24] hover:shadow-[0_0_30px_rgba(251,191,36,0.2)] hover:-translate-y-6 transition-all duration-300 order-2 transform -translate-y-4 relative group cursor-default">
              <div className="absolute inset-0 bg-gradient-to-b from-[#fbbf24]/5 to-transparent rounded-3xl pointer-events-none" />
              <div className="relative transform group-hover:scale-110 transition-transform duration-300 z-10">
                {filteredLeaderboard[0].avatarUrl ? (
                  <img src={filteredLeaderboard[0].avatarUrl} alt="Avatar" className="w-20 h-20 rounded-full object-cover shadow-lg border-4 border-[#fbbf24]/40" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-[#fbbf24] to-[#fef08a] text-black font-black flex items-center justify-center text-2xl shadow-lg border-4 border-[#fbbf24]/20 uppercase">
                    {filteredLeaderboard[0].name.substring(0, 2)}
                  </div>
                )}
                <div className="absolute -bottom-2 -right-2 bg-gradient-to-tr from-[#fbbf24] to-[#fef08a] text-black w-8 h-8 rounded-full flex items-center justify-center font-black text-sm border-2 border-outline shadow-xl">
                  1
                </div>
              </div>
              <div className="text-center mt-2 z-10">
                <h4 className="font-black text-base text-on-background truncate max-w-[150px] group-hover:text-[#fbbf24] transition-colors">{filteredLeaderboard[0].name}</h4>
                <p className="text-xs text-on-surface-variant font-medium truncate max-w-[150px]">{filteredLeaderboard[0].email}</p>
              </div>
              <div className="flex flex-col items-center z-10">
                <span className="text-3xl font-black text-[#fbbf24]">{filteredLeaderboard[0].solvedCount}</span>
                <span className="text-[10px] text-[#fbbf24] font-black uppercase tracking-widest flex items-center gap-1">
                  <Award size={12} /> Ultimate Coder
                </span>
              </div>
            </div>

            {/* Rank 3 */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl p-6 flex flex-col items-center gap-4 h-60 justify-center hover:border-[#d97706] hover:shadow-[0_0_20px_rgba(217,119,6,0.15)] hover:-translate-y-2 transition-all duration-300 order-3 relative group cursor-default">
              <div className="relative transform group-hover:scale-110 transition-transform duration-300">
                {filteredLeaderboard[2].avatarUrl ? (
                  <img src={filteredLeaderboard[2].avatarUrl} alt="Avatar" className="w-14 h-14 rounded-full object-cover shadow-md border-2 border-[#d97706]/30" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#b45309] to-[#d97706] text-black font-black flex items-center justify-center text-lg shadow-md border-2 border-white/10 uppercase">
                    {filteredLeaderboard[2].name.substring(0, 2)}
                  </div>
                )}
                <div className="absolute -bottom-2 -right-2 bg-gradient-to-tr from-[#b45309] to-[#d97706] text-black w-7 h-7 rounded-full flex items-center justify-center font-black text-xs border border-outline shadow-lg">
                  3
                </div>
              </div>
              <div className="text-center mt-2">
                <h4 className="font-extrabold text-sm text-on-background truncate max-w-[120px] group-hover:text-[#d97706] transition-colors">{filteredLeaderboard[2].name}</h4>
                <p className="text-[10px] text-outline font-semibold truncate max-w-[120px]">{filteredLeaderboard[2].email}</p>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-2xl font-black text-[#d97706]">{filteredLeaderboard[2].solvedCount}</span>
                <span className="text-[9px] text-outline font-bold uppercase tracking-wider">Solved</span>
              </div>
            </div>

          </div>
        )}

        {/* Leaderboard Table */}
        <div className="bg-surface-container-low backdrop-blur-md border border-outline-variant rounded-2xl overflow-hidden shadow-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Rank</th>
                <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest">User Details</th>
                <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center">Problems Solved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-4"><div className="h-6 w-8 bg-surface-container-highest rounded"></div></td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-surface-container-highest"></div>
                        <div className="flex flex-col gap-2">
                          <div className="h-4 w-32 bg-surface-container-highest rounded"></div>
                          <div className="h-3 w-40 bg-surface-container-highest rounded"></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center"><div className="h-6 w-16 bg-surface-container-highest rounded mx-auto"></div></td>
                  </tr>
                ))
              ) : filteredLeaderboard.map((entry, index) => {
                const rank = (page - 1) * limit + (index + 1);
                return (
                  <tr key={entry.userId} className="group hover:bg-surface-container-highest transition-all duration-300 cursor-default">
                    <td className="px-6 py-5 font-black text-lg transition-transform duration-300 group-hover:scale-110 group-hover:pl-8">
                      {rank === 1 ? <span className="text-[#fbbf24] drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]">#1</span> :
                       rank === 2 ? <span className="text-[#cbd5e1] drop-shadow-[0_0_8px_rgba(203,213,225,0.5)]">#2</span> :
                       rank === 3 ? <span className="text-[#d97706] drop-shadow-[0_0_8px_rgba(217,119,6,0.5)]">#3</span> :
                       <span className="text-outline">#{rank}</span>}
                    </td>
                    <td className="px-6 py-5 transition-transform duration-300 group-hover:translate-x-2">
                      <div className="flex items-center gap-4">
                        {entry.avatarUrl ? (
                          <img src={entry.avatarUrl} alt="Avatar" className="w-10 h-10 rounded-full object-cover shadow-sm ring-2 ring-transparent group-hover:ring-primary/30 transition-all duration-300" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center font-bold text-on-surface-variant text-sm uppercase ring-2 ring-transparent group-hover:ring-primary/30 transition-all duration-300">
                            {entry.name.substring(0, 2)}
                          </div>
                        )}
                        <div className="flex flex-col min-w-0">
                          <span className="font-extrabold text-sm text-on-background truncate max-w-[280px] group-hover:text-primary transition-colors">{entry.name}</span>
                          <span className="text-xs text-outline font-medium truncate max-w-[280px]">{entry.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center transition-transform duration-300 group-hover:-translate-x-2">
                      <span className={`inline-flex items-center gap-1.5 font-mono font-black text-base px-3.5 py-1.5 rounded-xl transition-all duration-300 ${
                        rank === 1 ? 'bg-[#fbbf24]/10 text-[#fbbf24] group-hover:bg-[#fbbf24]/20 group-hover:shadow-[0_0_10px_rgba(251,191,36,0.2)]' :
                        rank === 2 ? 'bg-[#cbd5e1]/10 text-[#cbd5e1] group-hover:bg-[#cbd5e1]/20 group-hover:shadow-[0_0_10px_rgba(203,213,225,0.2)]' :
                        rank === 3 ? 'bg-[#d97706]/10 text-[#d97706] group-hover:bg-[#d97706]/20 group-hover:shadow-[0_0_10px_rgba(217,119,6,0.2)]' :
                        'bg-surface-container-high text-primary group-hover:bg-primary/20 group-hover:shadow-[0_0_10px_rgba(100,100,255,0.2)]'
                      }`}>
                        {entry.solvedCount}
                      </span>
                    </td>
                  </tr>
                );
              })}
              
              {filteredLeaderboard.length === 0 && !loading && (
                <tr>
                  <td colSpan={3} className="py-12 text-center text-outline border-none font-bold">
                    No coders found. Check back later!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex items-center justify-between shrink-0 shadow-md">
          <span className="text-sm font-semibold text-on-surface-variant">
            Page {page} of {totalPages}
          </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="flex items-center justify-center p-2 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-outline-variant"
              >
                <ChevronLeft size={18} className="text-on-surface" />
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="flex items-center justify-center p-2 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-outline-variant"
              >
                <ChevronRight size={18} className="text-on-surface" />
              </button>
            </div>
          </div>
        
      </div>
    </div>
  );
}

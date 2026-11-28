import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Trophy, Award, Search, ChevronLeft, ChevronRight, Star, AlertTriangle, CheckCircle2 } from 'lucide-react';

export function GlobalLeaderboard() {
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [platform, setPlatform] = useState('lms');
  const [timeRange, setTimeRange] = useState('all_time');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [sortBy, setSortBy] = useState('rating');
  const [sortOrder, setSortOrder] = useState('desc');
  const limit = 10;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/admin/leaderboard?page=${page}&limit=${limit}&platform=${platform}&search=${searchTerm}&timeRange=${timeRange}&date=${selectedDate}&sortBy=${sortBy}&sortOrder=${sortOrder}`);
        setData(res.data);
      } catch (err) {
        console.error('Failed to fetch leaderboard:', err);
      } finally {
        setLoading(false);
      }
    };
    
    const timer = setTimeout(() => fetchLeaderboard(), 300);
    return () => clearTimeout(timer);
  }, [page, limit, platform, searchTerm, timeRange, selectedDate, sortBy, sortOrder]);

  const leaderboard = data?.data || [];
  const totalPages = data?.meta?.totalPages || 1;

  const tabs = [
    { id: 'lms', label: 'Overall LMS' },
    { id: 'leetcode', label: 'LeetCode' },
    { id: 'codeforces', label: 'Codeforces' },
    { id: 'codechef', label: 'CodeChef' }
  ];

  const getSortValue = (entry: any) => {
    if (platform === 'lms' || timeRange !== 'all_time') return entry.solvedCount || 0;
    return entry.rating || 0;
  };

  const getSortLabel = () => {
    if (platform === 'lms' || timeRange !== 'all_time') return 'Solved';
    return 'Rating';
  };

  const handleSort = (column: string) => {
    if (timeRange !== 'all_time') return;
    if (sortBy === column) {
      setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  const SortIcon = ({ column }: { column: string }) => {
    if (timeRange !== 'all_time') return null;
    if (sortBy !== column) return <span className="opacity-30 ml-1 text-[10px] inline-block">↕</span>;
    return <span className="ml-1 text-[10px] text-primary inline-block font-black">{sortOrder === 'desc' ? '↓' : '↑'}</span>;
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full text-on-background">
      <div className="p-8 max-w-6xl mx-auto w-full flex flex-col gap-8">
        
        {/* Header section */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-on-background mb-2 flex items-center gap-3">
              <Trophy className="text-primary w-8 h-8" /> Global Leaderboard
            </h1>
            <p className="text-on-surface-variant font-medium text-sm">
              Rankings of students across multiple competitive programming platforms.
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
              onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
              className="bg-surface-container-low border border-outline-variant text-on-surface-variant rounded-xl py-2.5 pl-9 pr-4 text-xs w-64 focus:outline-none focus:border-primary/50 transition-all font-semibold"
            />
          </div>
        </header>

        {/* Tabs & Filters */}
        <div className="flex flex-col md:flex-row gap-4 border-b border-outline-variant pb-px justify-between items-start md:items-end">
          <div className="flex gap-2 overflow-x-auto max-w-full hide-scrollbar">
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => { setPlatform(t.id); setPage(1); }}
                className={`px-6 py-3 font-bold text-sm transition-colors border-b-2 whitespace-nowrap ${
                  platform === t.id 
                    ? 'border-primary text-primary' 
                    : 'border-transparent text-outline hover:text-on-surface'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto max-w-full hide-scrollbar rounded-xl mb-1 border border-outline-variant bg-surface-container-low p-1">
             {[
               { id: 'all_time', label: 'ALL TIME' },
               { id: 'today', label: 'TODAY' },
               { id: 'this_week', label: 'THIS WEEK' },
               { id: 'date', label: 'DATE' }
             ].map(r => (
               <button
                 key={r.id}
                 onClick={() => { setTimeRange(r.id); setPage(1); }}
                 className={`px-4 py-2 font-bold text-[10px] sm:text-xs rounded-lg transition-colors whitespace-nowrap ${
                   timeRange === r.id 
                     ? 'bg-primary text-on-primary' 
                     : 'text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface'
                 }`}
               >
                 {r.label}
               </button>
             ))}
             {timeRange === 'date' && (
               <input 
                 type="date"
                 value={selectedDate}
                 onChange={(e) => { setSelectedDate(e.target.value); setPage(1); }}
                 className="bg-surface-container border border-outline-variant text-on-surface rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-primary ml-2"
               />
             )}
          </div>
        </div>

        {/* Podium for Top 3 */}
        {!loading && page === 1 && leaderboard.length >= 3 && searchTerm === '' && (
          <div className="grid grid-cols-3 gap-6 items-end max-w-3xl mx-auto w-full pt-4 pb-4">
            
            {/* Rank 2 */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl p-6 flex flex-col items-center gap-4 h-64 justify-center hover:border-[#cbd5e1] hover:shadow-[0_0_20px_rgba(203,213,225,0.15)] hover:-translate-y-2 transition-all duration-300 order-1 relative group cursor-default">
              <div className="relative transform group-hover:scale-110 transition-transform duration-300">
                {leaderboard[1].avatarUrl ? (
                  <img src={leaderboard[1].avatarUrl} alt="Avatar" className="w-16 h-16 rounded-full object-cover shadow-md border-2 border-[#cbd5e1]/30" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#94a3b8] to-[#cbd5e1] text-black font-black flex items-center justify-center text-xl shadow-md border-2 border-white/10 uppercase">
                    {leaderboard[1].name.substring(0, 2)}
                  </div>
                )}
                <div className="absolute -bottom-2 -right-2 bg-gradient-to-tr from-[#94a3b8] to-[#cbd5e1] text-black w-7 h-7 rounded-full flex items-center justify-center font-black text-xs border border-outline shadow-lg">2</div>
              </div>
              <div className="text-center mt-2">
                <h4 className="font-extrabold text-sm text-on-background truncate max-w-[130px] group-hover:text-[#cbd5e1] transition-colors">{leaderboard[1].name}</h4>
                {platform !== 'lms' && <p className="text-[10px] text-[#cbd5e1] font-semibold mt-1">@{leaderboard[1].username || leaderboard[1].userId}</p>}
              </div>
              <div className="flex flex-col items-center">
                <span className="text-2xl font-black text-[#cbd5e1]">{getSortValue(leaderboard[1])}</span>
                <span className="text-[9px] text-outline font-bold uppercase tracking-wider">{getSortLabel()}</span>
              </div>
            </div>

            {/* Rank 1 */}
            <div className="bg-surface-container-lowest border border-[#fbbf24]/50 rounded-3xl p-6 flex flex-col items-center gap-4 h-76 justify-center hover:border-[#fbbf24] hover:shadow-[0_0_30px_rgba(251,191,36,0.2)] hover:-translate-y-6 transition-all duration-300 order-2 transform -translate-y-4 relative group cursor-default">
              <div className="absolute inset-0 bg-gradient-to-b from-[#fbbf24]/5 to-transparent rounded-3xl pointer-events-none" />
              <div className="relative transform group-hover:scale-110 transition-transform duration-300 z-10">
                {leaderboard[0].avatarUrl ? (
                  <img src={leaderboard[0].avatarUrl} alt="Avatar" className="w-20 h-20 rounded-full object-cover shadow-lg border-4 border-[#fbbf24]/40" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-[#fbbf24] to-[#fef08a] text-black font-black flex items-center justify-center text-2xl shadow-lg border-4 border-[#fbbf24]/20 uppercase">
                    {leaderboard[0].name.substring(0, 2)}
                  </div>
                )}
                <div className="absolute -bottom-2 -right-2 bg-gradient-to-tr from-[#fbbf24] to-[#fef08a] text-black w-8 h-8 rounded-full flex items-center justify-center font-black text-sm border-2 border-outline shadow-xl">1</div>
              </div>
              <div className="text-center mt-2 z-10">
                <h4 className="font-black text-base text-on-background truncate max-w-[150px] group-hover:text-[#fbbf24] transition-colors">{leaderboard[0].name}</h4>
                {platform !== 'lms' && <p className="text-xs text-[#fbbf24] font-medium mt-1">@{leaderboard[0].username || leaderboard[0].userId}</p>}
              </div>
              <div className="flex flex-col items-center z-10">
                <span className="text-3xl font-black text-[#fbbf24]">{getSortValue(leaderboard[0])}</span>
                <span className="text-[10px] text-[#fbbf24] font-black uppercase tracking-widest flex items-center gap-1">
                  <Award size={12} /> {getSortLabel()}
                </span>
              </div>
            </div>

            {/* Rank 3 */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-3xl p-6 flex flex-col items-center gap-4 h-60 justify-center hover:border-[#d97706] hover:shadow-[0_0_20px_rgba(217,119,6,0.15)] hover:-translate-y-2 transition-all duration-300 order-3 relative group cursor-default">
              <div className="relative transform group-hover:scale-110 transition-transform duration-300">
                {leaderboard[2].avatarUrl ? (
                  <img src={leaderboard[2].avatarUrl} alt="Avatar" className="w-14 h-14 rounded-full object-cover shadow-md border-2 border-[#d97706]/30" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#b45309] to-[#d97706] text-black font-black flex items-center justify-center text-lg shadow-md border-2 border-white/10 uppercase">
                    {leaderboard[2].name.substring(0, 2)}
                  </div>
                )}
                <div className="absolute -bottom-2 -right-2 bg-gradient-to-tr from-[#b45309] to-[#d97706] text-black w-7 h-7 rounded-full flex items-center justify-center font-black text-xs border border-outline shadow-lg">3</div>
              </div>
              <div className="text-center mt-2">
                <h4 className="font-extrabold text-sm text-on-background truncate max-w-[120px] group-hover:text-[#d97706] transition-colors">{leaderboard[2].name}</h4>
                {platform !== 'lms' && <p className="text-[10px] text-[#d97706] font-semibold mt-1">@{leaderboard[2].username || leaderboard[2].userId}</p>}
              </div>
              <div className="flex flex-col items-center">
                <span className="text-2xl font-black text-[#d97706]">{getSortValue(leaderboard[2])}</span>
                <span className="text-[9px] text-outline font-bold uppercase tracking-wider">{getSortLabel()}</span>
              </div>
            </div>

          </div>
        )}

        {/* Leaderboard Table */}
        <div className="bg-surface-container-low backdrop-blur-md border border-outline-variant rounded-2xl overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-max">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant">
                  <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Rank</th>
                  <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Student</th>
                  
                  {platform === 'lms' && <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center">{timeRange === 'all_time' ? 'Solved' : 'Solved (Period)'}</th>}
                  
                  {platform === 'leetcode' && (
                    <>
                      <th className={`px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center ${timeRange === 'all_time' ? 'cursor-pointer hover:text-primary transition-colors' : ''}`} onClick={() => handleSort('rating')}>
                        Rating<SortIcon column="rating" />
                      </th>
                      <th className={`px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center text-[#2cbb5d] ${timeRange === 'all_time' ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`} onClick={() => handleSort('easy')}>
                        E<SortIcon column="easy" />
                      </th>
                      <th className={`px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center text-[#ffc01e] ${timeRange === 'all_time' ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`} onClick={() => handleSort('medium')}>
                        M<SortIcon column="medium" />
                      </th>
                      <th className={`px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center text-[#ef4743] ${timeRange === 'all_time' ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`} onClick={() => handleSort('hard')}>
                        H<SortIcon column="hard" />
                      </th>
                      <th className={`px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center ${timeRange === 'all_time' ? 'cursor-pointer hover:text-primary transition-colors' : ''}`} onClick={() => handleSort('total')}>
                        {timeRange === 'all_time' ? 'Total' : 'Solved (Period)'}<SortIcon column="total" />
                      </th>
                      <th className={`px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center ${timeRange === 'all_time' ? 'cursor-pointer hover:text-primary transition-colors' : ''}`} onClick={() => handleSort('streak')}>
                        Streak<SortIcon column="streak" />
                      </th>
                    </>
                  )}

                  {platform === 'codeforces' && (
                    <>
                      <th className={`px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center ${timeRange === 'all_time' ? 'cursor-pointer hover:text-primary transition-colors' : ''}`} onClick={() => handleSort('rating')}>
                        Rating<SortIcon column="rating" />
                      </th>
                      <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center">Max Rating</th>
                      <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center">Contests</th>
                      <th className={`px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center ${timeRange === 'all_time' ? 'cursor-pointer hover:text-primary transition-colors' : ''}`} onClick={() => handleSort('total')}>
                        {timeRange === 'all_time' ? 'Solved' : 'Solved (Period)'}<SortIcon column="total" />
                      </th>
                      <th className={`px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center ${timeRange === 'all_time' ? 'cursor-pointer hover:text-primary transition-colors' : ''}`} onClick={() => handleSort('streak')}>
                        Streak<SortIcon column="streak" />
                      </th>
                    </>
                  )}

                  {platform === 'codechef' && (
                    <>
                      <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center">Rating</th>
                      <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center">Max</th>
                      <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center">Stars</th>
                      <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center">{timeRange === 'all_time' ? 'Solved' : 'Solved (Period)'}</th>
                    </>
                  )}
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
                      <td colSpan={5} className="px-6 py-4"><div className="h-6 w-16 bg-surface-container-highest rounded mx-auto"></div></td>
                    </tr>
                  ))
                ) : leaderboard.map((entry: any, index: number) => {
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
                            {platform === 'lms' ? (
                              <span className="text-xs text-outline font-medium truncate max-w-[280px]">{entry.email}</span>
                            ) : (
                              <span className="text-xs text-outline font-medium truncate max-w-[280px] flex items-center gap-1.5">
                                @{entry.username || entry.userId}
                                {entry.isVerified ? (
                                  <span title="Verified Profile" className="inline-flex"><CheckCircle2 size={12} className="text-[#2cbb5d]" /></span>
                                ) : (
                                  <span title="Unverified Profile" className="inline-flex"><AlertTriangle size={12} className="text-[#ef4743]" /></span>
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {platform === 'lms' && (
                        <td className="px-6 py-5 text-center transition-transform duration-300 group-hover:-translate-x-2">
                          <span className="inline-flex items-center font-mono font-black text-base px-3.5 py-1.5 bg-surface-container-high text-primary rounded-xl">
                            {entry.solvedCount}
                          </span>
                        </td>
                      )}

                      {platform === 'leetcode' && (
                        <>
                          <td className="px-6 py-5 text-center font-black text-[#ffa116]">{entry.rating || '-'}</td>
                          <td className="px-6 py-5 text-center font-medium text-[#2cbb5d]">{entry.solvedEasy || 0}</td>
                          <td className="px-6 py-5 text-center font-medium text-[#ffc01e]">{entry.solvedMedium || 0}</td>
                          <td className="px-6 py-5 text-center font-medium text-[#ef4743]">{entry.solvedHard || 0}</td>
                          <td className="px-6 py-5 text-center font-bold text-white">
                            {timeRange === 'all_time' ? entry.totalSolved : <span className="bg-primary/20 text-primary px-3 py-1 rounded-full font-black shadow-[0_0_10px_rgba(0,0,0,0.5)]">{entry.solvedCount}</span>}
                          </td>
                          <td className="px-6 py-5 text-center font-bold text-orange-400">
                            {entry.streak || 0} <span className="text-sm">🔥</span>
                          </td>
                        </>
                      )}

                      {platform === 'codeforces' && (
                        <>
                          <td className="px-6 py-5 text-center font-black text-[#3b82f6]">{entry.rating || '-'}</td>
                          <td className="px-6 py-5 text-center font-medium text-gray-400">{entry.maxRating || '-'}</td>
                          <td className="px-6 py-5 text-center font-medium text-gray-300">{entry.contestCount || 0}</td>
                          <td className="px-6 py-5 text-center font-bold text-white">
                            {timeRange === 'all_time' ? entry.totalSolved : <span className="bg-primary/20 text-primary px-3 py-1 rounded-full font-black shadow-[0_0_10px_rgba(0,0,0,0.5)]">{entry.solvedCount}</span>}
                          </td>
                          <td className="px-6 py-5 text-center font-bold text-orange-400">
                            {entry.streak || 0} <span className="text-sm">🔥</span>
                          </td>
                        </>
                      )}

                      {platform === 'codechef' && (
                        <>
                          <td className="px-6 py-5 text-center font-black text-[#8B4513]">{entry.rating || '-'}</td>
                          <td className="px-6 py-5 text-center font-medium text-gray-400">{entry.highestRating || '-'}</td>
                          <td className="px-6 py-5 text-center font-medium text-[#ffa116] flex items-center justify-center gap-1">
                            {entry.stars || 0} <Star size={12} fill="#ffa116" />
                          </td>
                          <td className="px-6 py-5 text-center font-bold text-white">
                            {timeRange === 'all_time' ? entry.totalSolved : <span className="bg-primary/20 text-primary px-3 py-1 rounded-full font-black shadow-[0_0_10px_rgba(0,0,0,0.5)]">{entry.solvedCount}</span>}
                          </td>
                        </>
                      )}

                    </tr>
                  );
                })}
                
                {leaderboard.length === 0 && !loading && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-outline border-none font-bold">
                      No coders found. Check back later!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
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

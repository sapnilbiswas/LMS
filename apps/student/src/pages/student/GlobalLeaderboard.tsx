import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Trophy, Award, Search, Users } from 'lucide-react';

export function GlobalLeaderboard() {
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    async function loadLeaderboard() {
      try {
        const { data } = await api.get('/leaderboard');
        setLeaderboard(data || []);
      } catch (err) {
        console.error('Failed to load global leaderboard', err);
      } finally {
        setLoading(false);
      }
    }
    loadLeaderboard();
  }, []);

  const filteredLeaderboard = leaderboard.filter(entry => 
    entry.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    entry.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-[#0a0f1d] w-full text-white">
      <div className="p-8 max-w-5xl mx-auto w-full flex flex-col gap-8">
        
        {/* Header section */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-white mb-2 flex items-center gap-3">
              <Trophy className="text-[#00d8ff] w-8 h-8" /> Institution Leaderboard
            </h1>
            <p className="text-gray-400 font-medium text-sm">
              Rankings of students who have solved the highest number of problems.
            </p>
          </div>

          {/* Search bar */}
          <div className="relative">
            <span className="absolute inset-y-0 left-3 flex items-center text-gray-500">
              <Search size={16} />
            </span>
            <input 
              type="text" 
              placeholder="Search student..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-[#0f172a] border border-gray-800 text-gray-300 rounded-xl py-2.5 pl-9 pr-4 text-xs w-64 focus:outline-none focus:border-[#00d8ff]/50 transition-all font-semibold"
            />
          </div>
        </header>

        {/* Podium for Top 3 */}
        {filteredLeaderboard.length >= 3 && searchTerm === '' && (
          <div className="grid grid-cols-3 gap-6 items-end max-w-3xl mx-auto w-full pt-8 pb-4">
            
            {/* Rank 2 */}
            <div className="bg-[#0f172a]/80 border border-gray-800 rounded-3xl p-6 flex flex-col items-center gap-4 h-64 justify-center hover:border-gray-700 transition-all shadow-lg order-1">
              <div className="relative">
                <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#94a3b8] to-[#cbd5e1] text-black font-black flex items-center justify-center text-xl shadow-md border-2 border-white/10 uppercase">
                  {filteredLeaderboard[1].name.substring(0, 2)}
                </div>
                <div className="absolute -bottom-2 -right-2 bg-gradient-to-tr from-[#94a3b8] to-[#cbd5e1] text-black w-7 h-7 rounded-full flex items-center justify-center font-black text-xs border border-[#0f172a]">
                  2
                </div>
              </div>
              <div className="text-center">
                <h4 className="font-extrabold text-sm text-white truncate max-w-[130px]">{filteredLeaderboard[1].name}</h4>
                <p className="text-[10px] text-gray-500 font-semibold truncate max-w-[130px]">{filteredLeaderboard[1].email}</p>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-2xl font-black text-[#cbd5e1]">{filteredLeaderboard[1].solvedCount}</span>
                <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider">Solved</span>
              </div>
            </div>

            {/* Rank 1 */}
            <div className="bg-[#0f172a]/90 border border-[#00d8ff]/30 rounded-3xl p-6 flex flex-col items-center gap-4 h-76 justify-center hover:border-[#00d8ff]/60 transition-all shadow-xl shadow-[#00d8ff]/5 order-2 transform -translate-y-4">
              <div className="relative">
                <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-[#fbbf24] to-[#fef08a] text-black font-black flex items-center justify-center text-2xl shadow-md border-4 border-[#fbbf24]/20 uppercase">
                  {filteredLeaderboard[0].name.substring(0, 2)}
                </div>
                <div className="absolute -bottom-2 -right-2 bg-gradient-to-tr from-[#fbbf24] to-[#fef08a] text-black w-8 h-8 rounded-full flex items-center justify-center font-black text-sm border-2 border-[#0f172a]">
                  1
                </div>
              </div>
              <div className="text-center">
                <h4 className="font-black text-base text-white truncate max-w-[150px]">{filteredLeaderboard[0].name}</h4>
                <p className="text-xs text-gray-400 font-medium truncate max-w-[150px]">{filteredLeaderboard[0].email}</p>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-3xl font-black text-[#fbbf24]">{filteredLeaderboard[0].solvedCount}</span>
                <span className="text-[10px] text-[#fbbf24] font-black uppercase tracking-widest flex items-center gap-1">
                  <Award size={12} /> Ultimate Coder
                </span>
              </div>
            </div>

            {/* Rank 3 */}
            <div className="bg-[#0f172a]/80 border border-gray-800 rounded-3xl p-6 flex flex-col items-center gap-4 h-60 justify-center hover:border-gray-700 transition-all shadow-lg order-3">
              <div className="relative">
                <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#b45309] to-[#d97706] text-black font-black flex items-center justify-center text-lg shadow-md border-2 border-white/10 uppercase">
                  {filteredLeaderboard[2].name.substring(0, 2)}
                </div>
                <div className="absolute -bottom-2 -right-2 bg-gradient-to-tr from-[#b45309] to-[#d97706] text-black w-7 h-7 rounded-full flex items-center justify-center font-black text-xs border border-[#0f172a]">
                  3
                </div>
              </div>
              <div className="text-center">
                <h4 className="font-extrabold text-sm text-white truncate max-w-[120px]">{filteredLeaderboard[2].name}</h4>
                <p className="text-[10px] text-gray-500 font-semibold truncate max-w-[120px]">{filteredLeaderboard[2].email}</p>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-2xl font-black text-[#d97706]">{filteredLeaderboard[2].solvedCount}</span>
                <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider">Solved</span>
              </div>
            </div>

          </div>
        )}

        {/* Leaderboard Table */}
        <div className="bg-[#0f172a]/60 backdrop-blur-md border border-gray-800 rounded-2xl overflow-hidden shadow-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0f172a] border-b border-gray-800">
                <th className="px-6 py-4.5 text-xs font-bold text-gray-400 uppercase tracking-widest">Rank</th>
                <th className="px-6 py-4.5 text-xs font-bold text-gray-400 uppercase tracking-widest">User Details</th>
                <th className="px-6 py-4.5 text-xs font-bold text-gray-400 uppercase tracking-widest text-center">Problems Solved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/40">
              {filteredLeaderboard.map((entry, index) => {
                const rank = index + 1;
                return (
                  <tr key={entry.userId} className="hover:bg-[#1a233d]/30 transition-colors">
                    <td className="px-6 py-5 font-black text-lg">
                      {rank === 1 ? <span className="text-[#fbbf24]">#1</span> :
                       rank === 2 ? <span className="text-[#cbd5e1]">#2</span> :
                       rank === 3 ? <span className="text-[#d97706]">#3</span> :
                       <span className="text-gray-500">#{rank}</span>}
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#1e293b] flex items-center justify-center font-bold text-gray-300 text-sm uppercase">
                          {entry.name.substring(0, 2)}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-extrabold text-sm text-white truncate max-w-[280px]">{entry.name}</span>
                          <span className="text-xs text-gray-500 font-medium truncate max-w-[280px]">{entry.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <span className={`inline-flex items-center gap-1.5 font-mono font-black text-base px-3.5 py-1.5 rounded-xl ${
                        rank === 1 ? 'bg-[#fbbf24]/10 text-[#fbbf24]' :
                        rank === 2 ? 'bg-[#cbd5e1]/10 text-[#cbd5e1]' :
                        rank === 3 ? 'bg-[#d97706]/10 text-[#d97706]' :
                        'bg-gray-800/20 text-[#00d8ff]'
                      }`}>
                        {entry.solvedCount}
                      </span>
                    </td>
                  </tr>
                );
              })}
              
              {filteredLeaderboard.length === 0 && !loading && (
                <tr>
                  <td colSpan={3} className="py-12 text-center text-gray-500 border-none font-bold">
                    No coders found. Check back later!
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

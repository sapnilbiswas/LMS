import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Trophy, Award, Search } from 'lucide-react';

export function GlobalLeaderboard() {
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    async function loadLeaderboard() {
      try {
        const { data } = await api.get('/admin/leaderboard');
        setLeaderboard(data || []);
      } catch (err) {
        console.error('Failed to load global admin leaderboard', err);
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
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
      <div className="p-8 max-w-5xl mx-auto w-full flex flex-col gap-8 text-on-background">
        
        {/* Header section */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
          <div>
            <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3">
              <Trophy className="text-primary w-8 h-8" /> Student Performance Rankings
            </h1>
            <p className="text-on-surface-variant font-medium text-sm">
              College wide standings based on total unique programming tasks resolved by student developers.
            </p>
          </div>

          {/* Search bar */}
          <div className="relative">
            <span className="absolute inset-y-0 left-3 flex items-center text-on-surface-variant">
              <Search size={16} />
            </span>
            <input 
              type="text" 
              placeholder="Search student..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-surface border border-outline-variant text-on-surface rounded-xl py-2.5 pl-9 pr-4 text-xs w-64 focus:outline-none focus:border-primary/50 transition-all font-semibold"
            />
          </div>
        </header>

        {/* Podium for Top 3 */}
        {filteredLeaderboard.length >= 3 && searchTerm === '' && (
          <div className="grid grid-cols-3 gap-6 items-end max-w-3xl mx-auto w-full pt-8 pb-4">
            
            {/* Rank 2 */}
            <div className="bg-surface border border-outline-variant rounded-3xl p-6 flex flex-col items-center gap-4 h-64 justify-center hover:border-outline transition-all shadow-lg order-1">
              <div className="relative">
                <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-slate-400 to-slate-200 text-black font-black flex items-center justify-center text-xl shadow-md border border-outline-variant uppercase">
                  {filteredLeaderboard[1].name.substring(0, 2)}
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
            <div className="bg-surface border border-primary/30 rounded-3xl p-6 flex flex-col items-center gap-4 h-72 justify-center hover:border-primary transition-all shadow-xl order-2 transform -translate-y-4">
              <div className="relative">
                <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 text-black font-black flex items-center justify-center text-2xl shadow-md border-2 border-amber-500/20 uppercase">
                  {filteredLeaderboard[0].name.substring(0, 2)}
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
            <div className="bg-surface border border-outline-variant rounded-3xl p-6 flex flex-col items-center gap-4 h-60 justify-center hover:border-outline transition-all shadow-lg order-3">
              <div className="relative">
                <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-amber-800 to-amber-600 text-white font-black flex items-center justify-center text-lg shadow-md border border-outline-variant uppercase">
                  {filteredLeaderboard[2].name.substring(0, 2)}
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
        <div className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container border-b border-outline-variant">
                <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Rank</th>
                <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest">User Details</th>
                <th className="px-6 py-4.5 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-center">Problems Solved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredLeaderboard.map((entry, index) => {
                const rank = index + 1;
                return (
                  <tr key={entry.userId} className="hover:bg-surface-variant/20 transition-colors">
                    <td className="px-6 py-5 font-black text-lg">
                      {rank === 1 ? <span className="text-amber-500">#1</span> :
                       rank === 2 ? <span className="text-slate-400">#2</span> :
                       rank === 3 ? <span className="text-amber-700">#3</span> :
                       <span className="text-on-surface-variant">#{rank}</span>}
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-secondary-container flex items-center justify-center font-bold text-on-secondary-container text-sm uppercase">
                          {entry.name.substring(0, 2)}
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
                  <td colSpan={3} className="py-12 text-center text-on-surface-variant border-none font-bold">
                    No coders found in this institution.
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

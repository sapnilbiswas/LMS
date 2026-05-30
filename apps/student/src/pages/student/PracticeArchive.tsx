import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Code2, Search, Play, Check, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

export function PracticeArchive() {
  const [problems, setProblems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProblems();
  }, []);

  const fetchProblems = async () => {
    try {
      const { data } = await api.get('/problems');
      setProblems(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
      <div className="p-8 max-w-7xl mx-auto w-full flex flex-col gap-8">
        <header className="flex justify-between items-end shrink-0">
          <div>
            <h1 className="font-headline-lg font-bold text-on-background mb-2 flex items-center gap-2">
              <Code2 className="text-primary" /> Practice Archive
            </h1>
            <p className="text-on-surface-variant font-body-md">Hone your skills with past contest problems and standard algorithms.</p>
          </div>
        </header>

        <div className="bg-surface border border-outline-variant rounded-xl flex-1 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-outline-variant flex gap-4 bg-surface-container-low">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" size={18} />
              <input 
                type="text"
                placeholder="Search problems by title..."
                className="w-full pl-9 pr-4 py-2 bg-surface border border-outline-variant rounded-lg text-sm focus:ring-1 focus:ring-primary focus:border-primary outline-none"
              />
            </div>
            <select className="bg-surface border border-outline-variant rounded-lg px-4 text-sm outline-none focus:ring-1 focus:ring-primary">
              <option>All Difficulties</option>
              <option>EASY</option>
              <option>MEDIUM</option>
              <option>HARD</option>
            </select>
          </div>

          <div className="flex-1 overflow-auto">
            <table className="w-full text-left whitespace-nowrap">
              <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Title</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Difficulty</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Status</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {problems.map((prob) => (
                  <tr key={prob.id} className="hover:bg-surface-container-lowest transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-body-md font-semibold text-on-surface">{prob.title}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2 py-1 rounded font-label-caps text-[10px] ${
                        prob.difficulty === 'EASY' ? 'bg-[green]/10 text-[green]' :
                        prob.difficulty === 'MEDIUM' ? 'bg-[#ff9900]/10 text-[#ff9900]' :
                        'bg-error-container text-on-error-container'
                      }`}>
                        {prob.difficulty}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {prob.status === 'SOLVED' ? (
                        <span className="text-[green] font-bold text-sm flex items-center gap-1.5"><Check size={16}/> Solved</span>
                      ) : prob.status === 'ATTEMPTED' ? (
                        <span className="text-[#ff9900] font-bold text-sm flex items-center gap-1.5"><Clock size={16}/> Attempted</span>
                      ) : (
                        <span className="text-on-surface-variant text-sm">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link 
                        to={`/app/practice/${prob.id}`}
                        className="inline-flex items-center gap-2 text-primary hover:text-primary/80 font-body-sm font-semibold transition-colors"
                      >
                        <Play size={16} /> Solve
                      </Link>
                    </td>
                  </tr>
                ))}
                {problems.length === 0 && !loading && (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-on-surface-variant">
                      No practice problems available yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

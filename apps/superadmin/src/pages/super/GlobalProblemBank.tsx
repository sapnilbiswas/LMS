import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Globe, Search, Plus, FileCode2, Edit, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export function GlobalProblemBank() {
  const [problems, setProblems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchProblems(page);
  }, [page]);

  const fetchProblems = async (pageNum: number) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/super/problems?page=${pageNum}`);
      setProblems(data.data || []);
      if (data.meta) {
        setTotalPages(data.meta.totalPages);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditOpen = (prob: any) => {
    // We now have a dedicated ProblemEditor page! This will be handled by the Link below.
  };

  return (
    <div className="p-8 flex flex-col h-full bg-[#0a0f1d] text-white w-full grid-bg">
      <div className="flex justify-between items-end mb-8 shrink-0">
        <div>
          <h1 className="font-headline-lg font-bold text-white mb-2 flex items-center gap-2">
            <Globe className="text-tertiary" /> Global Problem Bank
          </h1>
          <p className="text-gray-400 font-body-md">Manage the central repository of algorithmic problems.</p>
        </div>
        <Link 
          to="/super/problems/new"
          className="bg-primary hover:bg-primary-container text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-md shadow-primary/20"
        >
          <Plus size={16} /> New Problem
        </Link>
      </div>

      <div className="bg-[#111827]/80 backdrop-blur-md border border-[#2d3748] rounded-2xl flex-1 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-[#2d3748] flex gap-4 bg-[#1f2937]/30">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input 
              type="text"
              placeholder="Search problems by title or tag..."
              className="w-full pl-9 pr-4 py-2 bg-[#0d111d] border border-[#2d3748] rounded-xl text-sm focus:border-primary-container outline-none text-white"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto scrollbar-thin">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-[#1f2937]/50 sticky top-0 z-10 border-b border-[#2d3748] text-xs font-bold text-gray-400 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3 font-semibold">Title</th>
                <th className="px-6 py-3 font-semibold">Difficulty</th>
                <th className="px-6 py-3 font-semibold">Author</th>
                <th className="px-6 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2d3748]">
              {problems.map((prob) => (
                <tr key={prob.id} className="hover:bg-[#1f2937]/30 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <FileCode2 className="text-gray-500" size={20} />
                      <div className="font-semibold text-white">
                        {prob.displayId ? `${prob.displayId}. ` : ''}{prob.title}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                      prob.difficulty === 'EASY' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                      prob.difficulty === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' :
                      'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                      {prob.difficulty}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-body-sm text-gray-400">Global System</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-3 w-full opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link 
                        to={`/super/problems/${prob.id}`}
                        className="text-primary-container hover:underline font-bold text-sm flex items-center gap-1"
                      >
                        <Edit size={14} /> Edit
                      </Link>
                      <button 
                        onClick={async () => {
                          if (confirm('Are you sure you want to delete this problem globally?')) {
                            try {
                              await api.delete(`/super/problems/${prob.id}`);
                              fetchProblems(page);
                            } catch (e: any) {
                              alert(e.response?.data?.error?.message || 'Failed to delete problem');
                            }
                          }
                        }}
                        className="text-red-400 hover:text-red-300 font-bold text-sm flex items-center gap-1 transition-colors"
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {problems.length === 0 && !loading && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-500 font-semibold">
                    No problems found in the global bank.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {totalPages > 1 && (
          <div className="shrink-0 p-4 border-t border-[#2d3748] bg-[#1f2937]/30 flex justify-between items-center text-sm font-body-sm text-gray-400">
            <div>
              Showing page {page} of {totalPages}
            </div>
            <div className="flex items-center gap-2">
              <button 
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="p-1 hover:text-white disabled:opacity-50 disabled:hover:text-gray-400 transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <button 
                disabled={page >= totalPages}
                onClick={() => setPage(p => p + 1)}
                className="p-1 hover:text-white disabled:opacity-50 disabled:hover:text-gray-400 transition-colors"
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

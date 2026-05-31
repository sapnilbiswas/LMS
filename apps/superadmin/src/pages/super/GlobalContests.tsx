import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Trophy, ChevronLeft, ChevronRight, Trash2, Calendar, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export function GlobalContests() {
  const [contests, setContests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchContests(page);
  }, [page]);

  const fetchContests = async (pageNum: number) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/super/contests?page=${pageNum}`);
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

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this contest globally? This action cannot be undone.')) {
      try {
        await api.delete(`/super/contests/${id}`);
        fetchContests(page);
      } catch (e: any) {
        alert(e.response?.data?.error?.message || 'Failed to delete contest');
      }
    }
  };

  return (
    <div className="p-8 flex flex-col h-full bg-[#0a0f1d] text-white w-full grid-bg">
      <div className="flex justify-between items-end mb-8 shrink-0">
        <div>
          <h1 className="font-headline-lg font-bold text-white mb-2 flex items-center gap-2">
            <Trophy className="text-tertiary" /> Global Contests
          </h1>
          <p className="text-gray-400 font-body-md">View and manage all contests created across all institutions.</p>
        </div>
      </div>

      <div className="bg-[#111827]/80 backdrop-blur-md border border-[#2d3748] rounded-2xl flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-auto scrollbar-thin">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-[#1f2937]/50 sticky top-0 z-10 border-b border-[#2d3748] text-xs font-bold text-gray-400 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3 font-semibold">Title & ID</th>
                <th className="px-6 py-3 font-semibold">Institution</th>
                <th className="px-6 py-3 font-semibold">Status / Time</th>
                <th className="px-6 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2d3748]">
              {contests.map((contest) => (
                <tr key={contest.id} className="hover:bg-[#1f2937]/30 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-white">
                      {contest.title}
                    </div>
                    <div className="text-xs text-gray-500 font-mono mt-0.5">
                      {contest.id}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <Building2 size={14} />
                      {contest.college?.name || 'Global (System)'}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded font-bold text-[10px] w-fit ${
                        contest.status === 'ACTIVE' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                        contest.status === 'UPCOMING' ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' :
                        'bg-gray-500/10 text-gray-400 border border-gray-500/20'
                      }`}>
                        {contest.status}
                      </span>
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Calendar size={12} />
                        {new Date(contest.startTime).toLocaleDateString()}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-3 w-full opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleDelete(contest.id)}
                        className="text-red-400 hover:text-red-300 font-bold text-sm flex items-center gap-1 transition-colors"
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {contests.length === 0 && !loading && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-500 font-semibold">
                    No contests found globally.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {totalPages > 1 && (
          <div className="p-4 border-t border-[#2d3748] bg-[#1f2937]/30 flex items-center justify-between">
            <p className="text-sm text-gray-400">
              Page <span className="font-bold text-white">{page}</span> of <span className="font-bold text-white">{totalPages}</span>
            </p>
            <div className="flex gap-2">
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded-lg bg-[#2d3748] text-white disabled:opacity-50 hover:bg-[#374151] transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <button 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-2 rounded-lg bg-[#2d3748] text-white disabled:opacity-50 hover:bg-[#374151] transition-colors"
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

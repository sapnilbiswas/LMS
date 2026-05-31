import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Globe, Search, Plus, FileCode2, Edit, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function GlobalProblemBank() {
  const [problems, setProblems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    statementMd: '',
    difficulty: 'EASY',
    tags: '',
    cpuTimeLimit: 2,
    memoryLimit: 256000
  });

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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const tagsArray = formData.tags.split(',').map(t => t.trim()).filter(Boolean);
      await api.post('/super/problems', {
        ...formData,
        tags: tagsArray
      });
      setIsModalOpen(false);
      setFormData({
        title: '', statementMd: '', difficulty: 'EASY', tags: '', cpuTimeLimit: 2, memoryLimit: 256000
      });
      fetchProblems(page);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to create problem');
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
        <button 
          onClick={() => {
            setFormData({
              title: '', statementMd: '', difficulty: 'EASY', tags: '', cpuTimeLimit: 2, memoryLimit: 256000
            });
            setIsModalOpen(true);
          }}
          className="bg-primary hover:bg-primary-container text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-md shadow-primary/20"
        >
          <Plus size={16} /> New Problem
        </button>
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
                    <Link 
                      to={`/super/problems/${prob.id}`}
                      className="text-primary-container hover:underline font-bold text-sm flex items-center justify-end gap-1 w-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Edit size={14} /> Edit
                    </Link>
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

      {/* Create Problem Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-[#070b16]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-[#2d3748] rounded-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-full">
            <div className="p-6 border-b border-[#2d3748] flex justify-between items-center">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Globe className="text-tertiary" /> Create Global Problem
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white transition-colors">
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <form id="createProblemForm" onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1">Title</label>
                  <input 
                    required
                    type="text" 
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    className="w-full bg-[#1e293b] border border-[#334155] rounded-xl px-4 py-2.5 text-white outline-none focus:border-primary-container" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1">Statement (Markdown)</label>
                  <textarea 
                    required
                    rows={6}
                    value={formData.statementMd}
                    onChange={(e) => setFormData({...formData, statementMd: e.target.value})}
                    className="w-full bg-[#1e293b] border border-[#334155] rounded-xl px-4 py-2.5 text-white outline-none focus:border-primary-container font-mono text-sm resize-y"
                    placeholder="# Problem Statement&#10;Write markdown here..."
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 mb-1">Difficulty</label>
                    <select 
                      value={formData.difficulty}
                      onChange={(e) => setFormData({...formData, difficulty: e.target.value})}
                      className="w-full bg-[#1e293b] border border-[#334155] rounded-xl px-4 py-2.5 text-white outline-none focus:border-primary-container"
                    >
                      <option value="EASY">Easy</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HARD">Hard</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 mb-1">Tags (comma separated)</label>
                    <input 
                      type="text" 
                      value={formData.tags}
                      onChange={(e) => setFormData({...formData, tags: e.target.value})}
                      className="w-full bg-[#1e293b] border border-[#334155] rounded-xl px-4 py-2.5 text-white outline-none focus:border-primary-container" 
                      placeholder="arrays, math"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 mb-1">CPU Time Limit (seconds)</label>
                    <input 
                      type="number" 
                      min="1"
                      value={formData.cpuTimeLimit}
                      onChange={(e) => setFormData({...formData, cpuTimeLimit: parseInt(e.target.value)})}
                      className="w-full bg-[#1e293b] border border-[#334155] rounded-xl px-4 py-2.5 text-white outline-none focus:border-primary-container" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 mb-1">Memory Limit (KB)</label>
                    <input 
                      type="number" 
                      min="1"
                      value={formData.memoryLimit}
                      onChange={(e) => setFormData({...formData, memoryLimit: parseInt(e.target.value)})}
                      className="w-full bg-[#1e293b] border border-[#334155] rounded-xl px-4 py-2.5 text-white outline-none focus:border-primary-container" 
                    />
                  </div>
                </div>
              </form>
            </div>
            
            <div className="p-6 border-t border-[#2d3748] flex justify-end gap-3 bg-[#1f2937]/30">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="px-5 py-2.5 rounded-xl font-bold text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit"
                form="createProblemForm"
                className="bg-primary hover:bg-primary-container text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-md shadow-primary/20"
              >
                Create Problem
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

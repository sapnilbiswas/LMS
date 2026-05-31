import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Database, Search, Plus, FileCode2, Edit, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

export function AdminProblemBank() {
  const [problems, setProblems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Reset page to 1 when search query changes
  useEffect(() => {
    setPage(1);
  }, [searchQuery]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchProblems();
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, page]);

  const fetchProblems = async () => {
    try {
      const params: any = {};
      if (searchQuery) params.q = searchQuery;
      if (page > 1) params.page = page;

      const { data } = await api.get('/admin/problems', { params });
      setProblems(data.data || data || []);
      setTotalPages(data.meta?.totalPages || 1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 flex flex-col h-full">
      <div className="flex justify-between items-end mb-8 shrink-0">
        <div>
          <h1 className="font-headline-lg font-bold text-on-background mb-2 flex items-center gap-2">
            <Database className="text-primary" /> Problem Bank
          </h1>
          <p className="text-on-surface-variant font-body-md">Manage your institution's algorithmic problems.</p>
        </div>
        <Link 
          to="/admin/problems/new"
          className="bg-primary text-on-primary px-4 py-2 rounded-lg font-label-caps flex items-center gap-2 hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus size={16} /> New Problem
        </Link>
      </div>

      <div className="bg-surface border border-outline-variant rounded-xl flex-1 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-outline-variant flex gap-4 bg-surface-container-low">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" size={18} />
            <input 
              type="text"
              placeholder="Search problems..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-surface border border-outline-variant rounded-lg text-sm focus:ring-1 focus:ring-primary focus:border-primary outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant">
              <tr>
                <th className="px-6 py-3 font-label-caps text-on-surface-variant">Title</th>
                <th className="px-6 py-3 font-label-caps text-on-surface-variant">Difficulty</th>
                <th className="px-6 py-3 font-label-caps text-on-surface-variant">Status</th>
                <th className="px-6 py-3 font-label-caps text-on-surface-variant text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {problems.map((prob) => (
                <tr key={prob.id} className="hover:bg-surface-container-lowest transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <FileCode2 className="text-on-surface-variant" size={20} />
                      <div>
                        <div className="font-body-md font-semibold text-on-surface">
                          {prob.displayId ? `${prob.displayId}. ` : ''}{prob.title}
                        </div>
                      </div>
                    </div>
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
                    <span className={`inline-flex items-center px-2 py-1 rounded font-label-caps text-[10px] ${
                      prob.visibility === 'PUBLIC' ? 'bg-primary-container/20 text-primary' :
                      prob.visibility === 'DRAFT' ? 'bg-surface-variant text-on-surface-variant' :
                      'bg-secondary-container/20 text-secondary'
                    }`}>
                      {prob.visibility || 'DRAFT'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      {prob.visibility !== 'PUBLIC' ? (
                        <button 
                          onClick={async () => {
                            try {
                              await api.post(`/admin/problems/${prob.id}/publish`, {});
                              toast.success('Problem published successfully');
                              fetchProblems();
                            } catch (e) {
                              toast.error('Failed to publish problem');
                            }
                          }}
                          className="text-primary font-label-caps text-xs hover:underline mr-2"
                        >
                          Publish
                        </button>
                      ) : (
                        <button 
                          onClick={async () => {
                            try {
                              await api.post(`/admin/problems/${prob.id}/unpublish`, {});
                              toast.success('Problem unpublished successfully');
                              fetchProblems();
                            } catch (e) {
                              toast.error('Failed to unpublish problem');
                            }
                          }}
                          className="text-[#ff9900] font-label-caps text-xs hover:underline mr-2"
                        >
                          Unpublish
                        </button>
                      )}
                      <Link to={`/admin/problems/${prob.id}`} className="text-on-surface-variant hover:text-primary transition-colors">
                        <Edit size={18} />
                      </Link>
                      <button 
                        onClick={async () => {
                          if (confirm('Are you sure you want to delete this problem?')) {
                            try {
                              await api.delete(`/admin/problems/${prob.id}`);
                              toast.success('Problem deleted successfully');
                              fetchProblems();
                            } catch (e: any) {
                              toast.error(e.response?.data?.error?.message || 'Failed to delete problem');
                            }
                          }
                        }}
                        className="text-on-surface-variant hover:text-error transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {problems.length === 0 && !loading && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-on-surface-variant">
                    No problems found. Create one to start.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-outline-variant bg-surface flex items-center justify-between">
            <span className="text-sm text-on-surface-variant font-medium">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="p-2 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-variant disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                className="p-2 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-variant disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

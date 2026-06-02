import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Shield, Search, Plus, Trash2, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Loader } from '../../components/ui/Loader';

export function AdminsList() {
  const [admins, setAdmins] = useState<any[]>([]);
  const [colleges, setColleges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  const [showModal, setShowModal] = useState(false);
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '', collegeId: '' });

  useEffect(() => {
    fetchData(page);
  }, [page]);

  const fetchData = async (pageNum: number) => {
    setLoading(true);
    try {
      const [adminsRes, collegesRes] = await Promise.all([
        api.get(`/super/admins?page=${pageNum}`),
        api.get('/super/colleges?limit=1000') // fetch more colleges for dropdown
      ]);
      setAdmins(adminsRes.data?.data || []);
      if (adminsRes.data?.meta) {
        setTotalPages(adminsRes.data.meta.totalPages);
      }
      // Colleges API is now paginated, but for dropdown we ideally need all.
      // Assuming collegesRes.data.data contains enough or we should make a separate unpaginated call.
      // For now, we will use the paginated data.data for the dropdown (might be incomplete).
      setColleges(collegesRes.data?.data || collegesRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/super/admins', newAdmin);
      setShowModal(false);
      setNewAdmin({ name: '', email: '', password: '', collegeId: '' });
      fetchData(page);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to create admin');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this admin? They will lose all access immediately.')) return;
    try {
      await api.delete(`/super/admins/${id}`);
      fetchData(page);
    } catch (err) {
      alert('Failed to delete admin');
    }
  };
  if (loading && admins.length === 0) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-y-auto w-full">
        <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6 relative h-full">
          <div className="flex justify-between items-end mb-8 shrink-0 animate-pulse">
            <div>
              <div className="h-8 w-48 bg-surface-container-highest rounded mb-2"></div>
              <div className="h-4 w-72 bg-surface-container-highest rounded"></div>
            </div>
            <div className="h-10 w-36 bg-surface-container-highest rounded-xl"></div>
          </div>

          <div className="bg-surface-container-low border border-outline-variant rounded-2xl flex-1 flex flex-col overflow-hidden shadow-sm animate-pulse">
            <div className="p-4 border-b border-outline-variant flex gap-4 bg-surface-container">
              <div className="h-10 w-96 max-w-sm bg-surface-container-highest rounded-xl"></div>
            </div>

            <div className="flex-1 overflow-hidden">
              <table className="w-full text-left whitespace-nowrap">
                <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                  <tr>
                    {[1, 2, 3, 4].map((i) => (
                      <th key={i} className="px-6 py-3"><div className="h-4 w-24 bg-surface-container-highest rounded"></div></th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <tr key={i}>
                      <td className="px-6 py-4">
                        <div className="h-5 w-40 bg-surface-container-highest rounded mb-1.5"></div>
                        <div className="h-3 w-48 bg-surface-container-highest rounded"></div>
                      </td>
                      <td className="px-6 py-4"><div className="h-5 w-48 bg-surface-container-highest rounded"></div></td>
                      <td className="px-6 py-4"><div className="h-5 w-32 bg-surface-container-highest rounded-full"></div></td>
                      <td className="px-6 py-4 text-right"><div className="h-5 w-16 bg-surface-container-highest rounded ml-auto"></div></td>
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
      <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6 relative h-full">
      <div className="flex justify-between items-end mb-8 shrink-0">
        <div>
          <h1 className="font-headline-lg font-bold text-on-surface mb-2 flex items-center gap-2">
            <Shield className="text-tertiary" /> Platform Admins
          </h1>
          <p className="text-on-surface-variant font-body-md">Manage institution administrators across the platform.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-primary hover:bg-primary-container text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-md shadow-primary/20"
        >
          <Plus size={16} /> New Admin
        </button>
      </div>

      <div className="bg-surface-container-low  border border-outline-variant rounded-2xl flex-1 flex flex-col overflow-hidden shadow-sm">
        <div className="p-4 border-b border-outline-variant flex gap-4 bg-surface-container">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" size={18} />
            <input 
              type="text"
              placeholder="Search admins..."
              className="w-full pl-9 pr-4 py-2 bg-surface border border-outline-variant rounded-xl text-sm focus:border-tertiary outline-none text-on-surface placeholder:text-on-surface-variant/70 transition-colors"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto scrollbar-thin">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant text-xs font-bold text-on-surface-variant uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3 font-semibold">Name</th>
                <th className="px-6 py-3 font-semibold">Email</th>
                <th className="px-6 py-3 font-semibold">Institution</th>
                <th className="px-6 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {admins.map((admin) => (
                <tr key={admin.id} className="hover:bg-surface-variant transition-colors group">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-on-surface">{admin.name}</div>
                    <div className="font-mono text-xs text-on-surface-variant/70 mt-1">{admin.id}</div>
                  </td>
                  <td className="px-6 py-4 text-on-surface/90">{admin.email}</td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-bold text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {admin.collegeName}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleDelete(admin.id)}
                      className="text-on-surface-variant hover:text-error transition-colors p-1 rounded hover:bg-error/10 focus:opacity-100"
                      title="Remove Admin"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {admins.length === 0 && !loading && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-on-surface-variant font-semibold">
                    No admins found. Create one to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {totalPages > 1 && (
          <div className="p-4 border-t border-outline-variant bg-surface-container flex items-center justify-between">
            <p className="text-sm text-on-surface-variant">
              Page <span className="font-bold text-on-surface">{page}</span> of <span className="font-bold text-on-surface">{totalPages}</span>
            </p>
            <div className="flex gap-2">
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded-lg bg-surface border border-outline-variant text-on-surface disabled:opacity-50 hover:bg-surface-variant transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <button 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-2 rounded-lg bg-surface border border-outline-variant text-on-surface disabled:opacity-50 hover:bg-surface-variant transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60  flex items-center justify-center z-[200]">
          <div className="bg-surface border border-outline-variant rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-outline-variant bg-surface-container-low">
              <h2 className="font-bold text-xl text-on-surface">Create New Admin</h2>
              <button onClick={() => setShowModal(false)} className="text-on-surface-variant hover:text-on-surface bg-surface-variant p-2 rounded-full">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-on-surface-variant mb-1">Name</label>
                <input 
                  required type="text"
                  value={newAdmin.name} onChange={e => setNewAdmin({...newAdmin, name: e.target.value})}
                  className="w-full px-4 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-xl text-sm focus:border-tertiary outline-none text-on-surface transition-colors" 
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-on-surface-variant mb-1">Email</label>
                <input 
                  required type="email"
                  value={newAdmin.email} onChange={e => setNewAdmin({...newAdmin, email: e.target.value})}
                  className="w-full px-4 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-xl text-sm focus:border-tertiary outline-none text-on-surface transition-colors" 
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-on-surface-variant mb-1">Password</label>
                <input 
                  required type="password" minLength={6}
                  value={newAdmin.password} onChange={e => setNewAdmin({...newAdmin, password: e.target.value})}
                  className="w-full px-4 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-xl text-sm focus:border-tertiary outline-none text-on-surface transition-colors" 
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-on-surface-variant mb-1">Assign to Institution (Optional)</label>
                <select 
                  value={newAdmin.collegeId} onChange={e => setNewAdmin({...newAdmin, collegeId: e.target.value})}
                  className="w-full px-4 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-xl text-sm focus:border-tertiary outline-none appearance-none text-on-surface transition-colors"
                >
                  <option value="">Global (No Institution)</option>
                  {colleges.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 text-on-surface-variant hover:text-on-surface font-semibold">
                  Cancel
                </button>
                <button type="submit" className="bg-primary hover:bg-primary-container text-white px-6 py-2.5 rounded-xl font-bold transition-colors shadow-md shadow-primary/20">
                  Create Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

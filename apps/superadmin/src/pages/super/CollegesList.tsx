import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Building2, Search, Plus, MoreVertical, ShieldAlert, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Loader } from '../../components/ui/Loader';

export function CollegesList() {
  const [colleges, setColleges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setOpenDropdownId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  useEffect(() => {
    fetchColleges(page);
  }, [page]);



  const fetchColleges = async (pageNum: number) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/super/colleges?page=${pageNum}`);
      setColleges(data.data || []);
      if (data.meta) {
        setTotalPages(data.meta.totalPages);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };



  const handleCreate = async () => {
    const name = prompt('Enter College Name:');
    if (!name) return;
    const slug = name.toUpperCase().replace(/\s+/g, '_');
    try {
      await api.post('/super/colleges', {
        name,
        slug
      });
      fetchColleges(page);
    } catch (err) {
      alert('Failed to create college: make sure the name and slug are unique.');
    }
  };

  const toggleStatus = async (collegeId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    if (!confirm(`Are you sure you want to ${newStatus.toLowerCase()} this institution?`)) return;
    try {
      await api.patch(`/super/colleges/${collegeId}`, { status: newStatus });
      fetchColleges(page);
    } catch (err) {
      alert('Failed to update status');
    }
    setOpenDropdownId(null);
  };
  if (loading && colleges.length === 0) {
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
                      <td className="px-6 py-4"><div className="h-5 w-32 bg-surface-container-highest rounded"></div></td>
                      <td className="px-6 py-4"><div className="h-5 w-20 bg-surface-container-highest rounded-full"></div></td>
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
            <Building2 className="text-tertiary" /> Institutions
          </h1>
          <p className="text-on-surface-variant font-body-md">Manage all registered colleges across the platform.</p>
        </div>
        <button 
          onClick={handleCreate}
          className="bg-primary hover:bg-primary-container text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-md shadow-primary/20"
        >
          <Plus size={16} /> New College
        </button>
      </div>

      <div className="bg-surface-container-low  border border-outline-variant rounded-2xl flex-1 flex flex-col overflow-hidden shadow-sm">
        <div className="p-4 border-b border-outline-variant flex gap-4 bg-surface-container">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" size={18} />
            <input 
              type="text"
              placeholder="Search institutions..."
              className="w-full pl-9 pr-4 py-2 bg-surface border border-outline-variant rounded-xl text-sm focus:border-tertiary outline-none text-on-surface placeholder:text-on-surface-variant/70 transition-colors"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto scrollbar-thin">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant text-xs font-bold text-on-surface-variant uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3 font-semibold">Name</th>
                <th className="px-6 py-3 font-semibold">Invite Slug</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {colleges.map((college) => (
                <tr key={college.id} className="hover:bg-surface-variant transition-colors group">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-on-surface">{college.name}</div>
                    <div className="font-mono text-xs text-on-surface-variant/70 mt-1">{college.id}</div>
                  </td>
                  <td className="px-6 py-4 font-mono text-on-surface/90">{college.slug}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                      college.status === 'ACTIVE' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                      {college.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right relative">
                    <Link 
                      to={`/super/colleges/${college.id}`}
                      className="text-tertiary hover:underline font-bold mr-4 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      Manage
                    </Link>
                    <div className="inline-block relative">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenDropdownId(openDropdownId === college.id ? null : college.id);
                        }}
                        className="text-on-surface-variant hover:text-on-surface transition-colors p-1 rounded hover:bg-surface-variant opacity-0 group-hover:opacity-100 focus:opacity-100"
                      >
                        <MoreVertical size={16} />
                      </button>
                      
                      {openDropdownId === college.id && (
                        <div className="absolute right-0 mt-2 w-48 bg-surface border border-outline-variant rounded-xl shadow-xl z-[100] overflow-hidden">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleStatus(college.id, college.status);
                            }}
                            className="w-full text-left px-4 py-3 text-sm text-on-surface/90 hover:bg-surface-variant hover:text-on-surface transition-colors flex items-center gap-2"
                          >
                            <ShieldAlert size={16} className={college.status === 'ACTIVE' ? 'text-red-400' : 'text-green-400'} />
                            {college.status === 'ACTIVE' ? 'Suspend Institution' : 'Activate Institution'}
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {colleges.length === 0 && !loading && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-on-surface-variant font-semibold">
                    No colleges found. Create one to get started.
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
      </div>
    </div>
  );
}


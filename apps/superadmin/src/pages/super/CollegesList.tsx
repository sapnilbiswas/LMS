import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Building2, Search, Plus, MoreVertical, ShieldAlert, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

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

  return (
    <div className="p-8 flex flex-col h-full bg-[#0a0f1d] text-white w-full grid-bg">
      <div className="flex justify-between items-end mb-8 shrink-0">
        <div>
          <h1 className="font-headline-lg font-bold text-white mb-2 flex items-center gap-2">
            <Building2 className="text-primary-container" /> Institutions
          </h1>
          <p className="text-gray-400 font-body-md">Manage all registered colleges across the platform.</p>
        </div>
        <button 
          onClick={handleCreate}
          className="bg-primary hover:bg-primary-container text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-md shadow-primary/20"
        >
          <Plus size={16} /> New College
        </button>
      </div>

      <div className="bg-[#111827]/80 backdrop-blur-md border border-[#2d3748] rounded-2xl flex-1 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-[#2d3748] flex gap-4 bg-[#1f2937]/30">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input 
              type="text"
              placeholder="Search institutions..."
              className="w-full pl-9 pr-4 py-2 bg-[#0d111d] border border-[#2d3748] rounded-xl text-sm focus:border-primary-container outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto scrollbar-thin">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-[#1f2937]/50 sticky top-0 z-10 border-b border-[#2d3748] text-xs font-bold text-gray-400 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3 font-semibold">Name</th>
                <th className="px-6 py-3 font-semibold">Invite Slug</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2d3748]">
              {colleges.map((college) => (
                <tr key={college.id} className="hover:bg-[#1f2937]/30 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-white">{college.name}</div>
                    <div className="font-mono text-xs text-gray-500 mt-1">{college.id}</div>
                  </td>
                  <td className="px-6 py-4 font-mono text-gray-300">{college.slug}</td>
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
                      className="text-primary-container hover:underline font-bold mr-4 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      Manage
                    </Link>
                    <div className="inline-block relative">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenDropdownId(openDropdownId === college.id ? null : college.id);
                        }}
                        className="text-gray-400 hover:text-white transition-colors p-1 rounded hover:bg-gray-800 opacity-0 group-hover:opacity-100 focus:opacity-100"
                      >
                        <MoreVertical size={16} />
                      </button>
                      
                      {openDropdownId === college.id && (
                        <div className="absolute right-0 mt-2 w-48 bg-[#1f2937] border border-[#2d3748] rounded-xl shadow-xl z-[100] overflow-hidden">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleStatus(college.id, college.status);
                            }}
                            className="w-full text-left px-4 py-3 text-sm text-gray-300 hover:bg-[#374151] hover:text-white transition-colors flex items-center gap-2"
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
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-500 font-semibold">
                    No colleges found. Create one to get started.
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


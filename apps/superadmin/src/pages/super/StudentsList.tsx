import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Users, Search, ChevronRight, School, Calendar, Mail, ChevronLeft } from 'lucide-react';
import { Loader } from '../../components/ui/Loader';
import { Link } from 'react-router-dom';

export function StudentsList() {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCollege, setSelectedCollege] = useState('');

  useEffect(() => {
    fetchStudents(page);
  }, [page]);



  const fetchStudents = async (pageNum: number) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/super/students?page=${pageNum}`);
      setStudents(data.data || []);
      if (data.meta) {
        setTotalPages(data.meta.totalPages);
      }
    } catch (err) {
      console.error('Failed to fetch students:', err);
    } finally {
      setLoading(false);
    }
  };

  const uniqueColleges = Array.from(new Set(students.map(s => s.collegeName).filter(Boolean)));

  const filteredStudents = students.filter((student) => {
    const search = (searchTerm || '').toLowerCase();
    const matchesSearch = (student.name || '').toLowerCase().includes(search) ||
                          (student.email || '').toLowerCase().includes(search) ||
                          (student.collegeName || '').toLowerCase().includes(search);
    const matchesCollege = selectedCollege ? student.collegeName === selectedCollege : true;
    return matchesSearch && matchesCollege;
  });
  if (loading && students.length === 0) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-y-auto w-full">
        <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6 relative h-full">
          <div className="flex justify-between items-end mb-8 shrink-0 animate-pulse">
            <div>
              <div className="h-8 w-48 bg-surface-container-highest rounded mb-2"></div>
              <div className="h-4 w-72 bg-surface-container-highest rounded"></div>
            </div>
          </div>

          <div className="bg-surface-container-low border border-outline-variant rounded-2xl flex-1 flex flex-col overflow-hidden shadow-sm animate-pulse">
            <div className="p-4 border-b border-outline-variant flex gap-4 bg-surface-container items-center">
              <div className="h-10 w-96 max-w-sm bg-surface-container-highest rounded-xl"></div>
              <div className="h-10 w-64 bg-surface-container-highest rounded-xl"></div>
              <div className="h-4 w-32 bg-surface-container-highest rounded ml-auto"></div>
            </div>

            <div className="flex-1 overflow-hidden">
              <table className="w-full text-left whitespace-nowrap">
                <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                  <tr>
                    {[1, 2, 3, 4].map((i) => (
                      <th key={i} className="px-6 py-4"><div className="h-4 w-24 bg-surface-container-highest rounded"></div></th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <tr key={i}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-surface-container-highest"></div>
                          <div>
                            <div className="h-5 w-32 bg-surface-container-highest rounded mb-1.5"></div>
                            <div className="h-3 w-40 bg-surface-container-highest rounded"></div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-5 w-32 bg-surface-container-highest rounded mb-1.5"></div>
                        <div className="h-3 w-20 bg-surface-container-highest rounded"></div>
                      </td>
                      <td className="px-6 py-4"><div className="h-5 w-24 bg-surface-container-highest rounded"></div></td>
                      <td className="px-6 py-4 text-right"><div className="h-8 w-24 bg-surface-container-highest rounded-xl ml-auto"></div></td>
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
      {/* Page Header */}
      <div className="flex justify-between items-end mb-8 shrink-0">
        <div>
          <h1 className="font-headline-lg font-bold text-on-surface mb-2 flex items-center gap-2">
            <Users className="text-tertiary" /> Student Directory
          </h1>
          <p className="text-on-surface-variant font-body-md">
            View and inspect profiles of all registered students cross-tenant.
          </p>
        </div>
      </div>

      {/* Main List Container */}
      <div className="bg-surface-container-low  border border-outline-variant rounded-2xl flex-1 flex flex-col overflow-hidden shadow-sm">
        {/* Filters */}
        <div className="p-4 border-b border-outline-variant flex gap-4 bg-surface-container items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" size={18} />
            <input 
              type="text"
              placeholder="Search by name, email or institution..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-surface border border-outline-variant rounded-xl text-sm focus:border-tertiary outline-none placeholder:text-on-surface-variant/70 text-on-surface transition-all"
            />
          </div>
          
          <div className="relative w-64">
            <select
              value={selectedCollege}
              onChange={(e) => setSelectedCollege(e.target.value)}
              className="w-full px-4 py-2 bg-surface border border-outline-variant rounded-xl text-sm focus:border-tertiary outline-none appearance-none text-on-surface transition-all cursor-pointer"
            >
              <option value="">All Institutions</option>
              {uniqueColleges.map((college, idx) => (
                <option key={idx} value={college as string}>{college as string}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center text-xs text-on-surface-variant font-medium ml-auto">
            Showing {filteredStudents.length} of {students.length} students
          </div>
        </div>

        {/* Table / List */}
        <div className="flex-1 overflow-auto scrollbar-thin">
          {loading ? (
            <div className="flex items-center justify-center h-64 text-on-surface-variant font-semibold">
              <span className="animate-pulse">Loading student directory...</span>
            </div>
          ) : (
            <table className="w-full text-left whitespace-nowrap">
              <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 font-semibold">Student info</th>
                  <th className="px-6 py-4 font-semibold">Institution</th>
                  <th className="px-6 py-4 font-semibold">Registered Date</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-surface-variant transition-colors group">
                    {/* Student Info */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-tertiary/20 border border-tertiary/30 flex items-center justify-center text-tertiary font-extrabold text-sm shadow-md">
                          {student.name?.[0]?.toUpperCase() || 'S'}
                        </div>
                        <div>
                          <div className="font-semibold text-on-surface group-hover:text-tertiary transition-colors">
                            {student.name}
                          </div>
                          <div className="text-xs text-on-surface-variant mt-1 flex items-center gap-1">
                            <Mail size={12} className="text-on-surface-variant/70" />
                            {student.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Institution */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <School size={16} className="text-on-surface-variant" />
                        <span className="text-sm text-on-surface/90 font-medium">{student.collegeName}</span>
                      </div>
                      {student.collegeSlug && (
                        <div className="text-[10px] text-on-surface-variant font-mono mt-1">slug: {student.collegeSlug}</div>
                      )}
                    </td>

                    {/* Registered On */}
                    <td className="px-6 py-4 text-sm text-on-surface/90">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-on-surface-variant" />
                        <span>{new Date(student.createdAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}</span>
                      </div>
                    </td>

                    {/* Action button */}
                    <td className="px-6 py-4 text-right">
                      <Link 
                        to={`/super/students/${student.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface border border-outline-variant hover:border-tertiary hover:bg-tertiary/10 text-on-surface hover:text-tertiary font-bold text-xs rounded-xl transition-all shadow-sm"
                      >
                        Inspect Profile
                        <ChevronRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}

                {filteredStudents.length === 0 && !loading && (
                  <tr>
                    <td colSpan={4} className="px-6 py-16 text-center text-on-surface-variant font-semibold">
                      No students found matching your criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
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

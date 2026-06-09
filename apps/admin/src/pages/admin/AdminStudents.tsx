import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Search, GraduationCap, Mail, AlertCircle, ChevronLeft, ChevronRight, User } from 'lucide-react';

export function AdminStudents() {
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const limit = 10;

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const res = await api.get('/admin/users/students');
        setData(Array.isArray(res.data) ? res.data : []);
      } catch (err: any) {
        console.error('Failed to fetch students', err.response?.data || err.message);
        setData([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchStudents();
  }, []);

  const studentsList = Array.isArray(data) ? data : [];

  const filteredStudents = studentsList.filter((s: any) => 
    s.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredStudents.length / limit) || 1;
  const paginatedStudents = filteredStudents.slice((page - 1) * limit, page * limit);

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-y-auto w-full">
        <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6 relative h-full">
          <div className="flex justify-between items-center mb-2 shrink-0 bg-surface-container-low border border-outline-variant p-6 rounded-2xl shadow-sm animate-pulse">
            <div>
              <div className="h-8 w-48 bg-surface-container-highest rounded mb-2"></div>
              <div className="h-4 w-72 bg-surface-container-highest rounded"></div>
            </div>
            <div className="h-12 w-24 bg-surface-container-highest rounded-xl"></div>
          </div>

          <div className="bg-surface-container-low border border-outline-variant rounded-2xl flex-1 flex flex-col overflow-hidden shadow-sm animate-pulse">
            <div className="p-5 border-b border-outline-variant flex gap-4 bg-surface-container-lowest">
              <div className="h-10 w-96 max-w-sm bg-surface-container-highest rounded-xl"></div>
            </div>

            <div className="flex-1 overflow-hidden">
              <table className="w-full text-left whitespace-nowrap">
                <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant">
                  <tr>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <th key={i} className="px-6 py-4"><div className="h-4 w-24 bg-surface-container-highest rounded"></div></th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <tr key={i}>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 bg-surface-container-highest rounded-xl"></div>
                          <div className="flex flex-col gap-2">
                            <div className="h-4 w-32 bg-surface-container-highest rounded"></div>
                            <div className="h-3 w-40 bg-surface-container-highest rounded"></div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex flex-col gap-2">
                          <div className="h-4 w-20 bg-surface-container-highest rounded-md"></div>
                          <div className="h-3 w-28 bg-surface-container-highest rounded"></div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex flex-col gap-2">
                          <div className="h-4 w-20 bg-surface-container-highest rounded-md"></div>
                          <div className="h-3 w-28 bg-surface-container-highest rounded"></div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex flex-col gap-2">
                          <div className="h-4 w-20 bg-surface-container-highest rounded-md"></div>
                          <div className="h-3 w-28 bg-surface-container-highest rounded"></div>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <div className="h-6 w-24 bg-surface-container-highest rounded-full ml-auto"></div>
                      </td>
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
        
        <div className="flex justify-between items-center shrink-0 bg-surface-container-low border border-outline-variant p-6 rounded-2xl shadow-sm">
          <div>
            <h1 className="font-headline-lg font-extrabold text-on-surface mb-2 flex items-center gap-3">
              <GraduationCap className="text-primary w-8 h-8" /> College Students
            </h1>
            <p className="text-on-surface-variant font-body-md">Manage and view all approved students in your college.</p>
          </div>
          <div className="bg-surface-container py-2 px-4 rounded-xl border border-outline-variant flex flex-col items-center justify-center shadow-inner">
            <div className="text-2xl font-black text-on-surface">{studentsList.length}</div>
            <div className="text-[10px] font-label-caps text-on-surface-variant">TOTAL STUDENTS</div>
          </div>
        </div>

        <div className="bg-surface-container-low border border-outline-variant rounded-2xl flex-1 flex flex-col overflow-hidden shadow-sm">
          <div className="p-5 border-b border-outline-variant flex gap-4 bg-surface-container-lowest">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant" size={18} />
              <input 
                type="text"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                className="w-full pl-10 pr-4 py-2.5 bg-surface border border-outline-variant rounded-xl text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all text-on-surface"
              />
            </div>
          </div>

          <div className="flex-1 overflow-auto scrollbar-thin">
            <table className="w-full text-left whitespace-nowrap">
              <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-4 font-label-caps text-on-surface-variant">Student</th>
                  <th className="px-6 py-4 font-label-caps text-on-surface-variant">LeetCode</th>
                  <th className="px-6 py-4 font-label-caps text-on-surface-variant">Codeforces</th>
                  <th className="px-6 py-4 font-label-caps text-on-surface-variant">CodeChef</th>
                  <th className="px-6 py-4 font-label-caps text-on-surface-variant text-right">Joined On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {paginatedStudents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-on-surface-variant flex flex-col items-center">
                      <AlertCircle size={32} className="mb-3 opacity-50 mx-auto" />
                      <p className="font-bold text-on-surface">No students found</p>
                    </td>
                  </tr>
                ) : (
                  paginatedStudents.map((s: any) => (
                    <tr key={s.id} className="hover:bg-surface-variant transition-colors group">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          {s.avatarUrl ? (
                            <img src={s.avatarUrl} alt="Avatar" className="w-10 h-10 rounded-xl object-cover shadow-sm border border-outline-variant" />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary font-bold flex items-center justify-center border border-primary/20 shadow-sm">
                              {s.name.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="flex flex-col">
                            <span className="font-bold text-on-surface">{s.name}</span>
                            <span className="text-xs text-on-surface-variant flex items-center gap-1"><Mail size={10} />{s.email}</span>
                          </div>
                        </div>
                      </td>
                      
                      {/* LeetCode */}
                      <td className="px-6 py-4">
                        {s.leetCodeProfile ? (
                          <div className="flex flex-col gap-1">
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#ffa116]/10 text-[#ffa116] font-bold text-xs border border-[#ffa116]/20 w-fit">
                              {s.leetCodeProfile.username}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-on-surface-variant font-medium">
                              <span>Rating: <strong className="text-on-surface">{s.leetCodeProfile.rating}</strong></span>
                              <span>•</span>
                              <span>Solved: <strong className="text-on-surface">{s.leetCodeProfile.totalSolved}</strong></span>
                            </div>
                          </div>
                        ) : <span className="text-outline-variant">-</span>}
                      </td>

                      {/* Codeforces */}
                      <td className="px-6 py-4">
                        {s.codeforcesProfile ? (
                          <div className="flex flex-col gap-1">
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#3b82f6]/10 text-[#3b82f6] font-bold text-xs border border-[#3b82f6]/20 w-fit">
                              {s.codeforcesProfile.username}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-on-surface-variant font-medium">
                              <span>Rating: <strong className="text-on-surface">{s.codeforcesProfile.rating}</strong></span>
                              <span>•</span>
                              <span>Solved: <strong className="text-on-surface">{s.codeforcesProfile.totalSolved}</strong></span>
                            </div>
                          </div>
                        ) : <span className="text-outline-variant">-</span>}
                      </td>

                      {/* CodeChef */}
                      <td className="px-6 py-4">
                        {s.codeChefProfile ? (
                          <div className="flex flex-col gap-1">
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#8B4513]/10 text-[#8B4513] font-bold text-xs border border-[#8B4513]/20 w-fit">
                              {s.codeChefProfile.username}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-on-surface-variant font-medium">
                              <span>Rating: <strong className="text-on-surface">{s.codeChefProfile.rating}</strong> ({s.codeChefProfile.stars})</span>
                              <span>•</span>
                              <span>Solved: <strong className="text-on-surface">{s.codeChefProfile.totalSolved}</strong></span>
                            </div>
                          </div>
                        ) : <span className="text-outline-variant">-</span>}
                      </td>

                      <td className="px-6 py-5 text-right">
                        <span className="text-xs font-medium text-on-surface-variant bg-surface-container py-1 px-2.5 rounded-full border border-outline-variant">
                          {new Date(s.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="px-6 py-5 border-t border-outline-variant bg-surface-container-lowest flex items-center justify-between">
              <span className="text-sm text-on-surface-variant font-medium">
                Showing <span className="font-bold text-on-surface">{(page - 1) * limit + 1}</span> to <span className="font-bold text-on-surface">{Math.min(page * limit, filteredStudents.length)}</span> of <span className="font-bold text-on-surface">{filteredStudents.length}</span> students
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="p-2.5 rounded-xl border border-outline-variant text-on-surface hover:bg-surface-variant disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  className="p-2.5 rounded-xl border border-outline-variant text-on-surface hover:bg-surface-variant disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

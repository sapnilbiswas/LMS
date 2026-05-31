import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Users, Search, ChevronRight, School, Calendar, Mail, ChevronLeft } from 'lucide-react';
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
    const search = searchTerm.toLowerCase();
    const matchesSearch = student.name?.toLowerCase().includes(search) ||
                          student.email?.toLowerCase().includes(search) ||
                          student.collegeName?.toLowerCase().includes(search);
    const matchesCollege = selectedCollege ? student.collegeName === selectedCollege : true;
    return matchesSearch && matchesCollege;
  });

  return (
    <div className="p-8 flex flex-col h-full bg-[#0a0f1d] text-white w-full grid-bg">
      {/* Page Header */}
      <div className="flex justify-between items-end mb-8 shrink-0">
        <div>
          <h1 className="font-headline-lg font-bold text-white mb-2 flex items-center gap-2">
            <Users className="text-primary-container" /> Student Directory
          </h1>
          <p className="text-gray-400 font-body-md">
            View and inspect profiles of all registered students cross-tenant.
          </p>
        </div>
      </div>

      {/* Main List Container */}
      <div className="bg-[#111827]/80 backdrop-blur-md border border-[#2d3748] rounded-2xl flex-1 flex flex-col overflow-hidden">
        {/* Filters */}
        <div className="p-4 border-b border-[#2d3748] flex gap-4 bg-[#1f2937]/30 items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input 
              type="text"
              placeholder="Search by name, email or institution..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-[#0d111d] border border-[#2d3748] rounded-xl text-sm focus:border-primary-container outline-none placeholder-gray-500 text-white transition-all"
            />
          </div>
          
          <div className="relative w-64">
            <select
              value={selectedCollege}
              onChange={(e) => setSelectedCollege(e.target.value)}
              className="w-full px-4 py-2 bg-[#0d111d] border border-[#2d3748] rounded-xl text-sm focus:border-primary-container outline-none appearance-none text-white transition-all cursor-pointer"
            >
              <option value="">All Institutions</option>
              {uniqueColleges.map((college, idx) => (
                <option key={idx} value={college as string}>{college as string}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center text-xs text-gray-400 font-medium ml-auto">
            Showing {filteredStudents.length} of {students.length} students
          </div>
        </div>

        {/* Table / List */}
        <div className="flex-1 overflow-auto scrollbar-thin">
          {loading ? (
            <div className="flex items-center justify-center h-64 text-gray-400 font-semibold">
              <span className="animate-pulse">Loading student directory...</span>
            </div>
          ) : (
            <table className="w-full text-left whitespace-nowrap">
              <thead className="bg-[#1f2937]/50 sticky top-0 z-10 border-b border-[#2d3748] text-xs font-bold text-gray-400 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 font-semibold">Student info</th>
                  <th className="px-6 py-4 font-semibold">Institution</th>
                  <th className="px-6 py-4 font-semibold">Registered Date</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2d3748]">
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-[#1f2937]/30 transition-colors group">
                    {/* Student Info */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary-container font-extrabold text-sm shadow-md">
                          {student.name?.[0]?.toUpperCase() || 'S'}
                        </div>
                        <div>
                          <div className="font-semibold text-white group-hover:text-primary-container transition-colors">
                            {student.name}
                          </div>
                          <div className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                            <Mail size={12} className="text-gray-500" />
                            {student.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Institution */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <School size={16} className="text-gray-500" />
                        <span className="text-sm text-gray-300 font-medium">{student.collegeName}</span>
                      </div>
                      {student.collegeSlug && (
                        <div className="text-[10px] text-gray-500 font-mono mt-1">slug: {student.collegeSlug}</div>
                      )}
                    </td>

                    {/* Registered On */}
                    <td className="px-6 py-4 text-sm text-gray-300">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-gray-500" />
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
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface border border-outline-variant hover:border-primary-container hover:bg-primary/10 text-white hover:text-primary-container font-bold text-xs rounded-xl transition-all shadow-sm"
                      >
                        Inspect Profile
                        <ChevronRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}

                {filteredStudents.length === 0 && !loading && (
                  <tr>
                    <td colSpan={4} className="px-6 py-16 text-center text-gray-500 font-semibold">
                      No students found matching your criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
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

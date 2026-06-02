import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Users, Plus, UserPlus, MoreVertical, ChevronLeft, ChevronRight } from 'lucide-react';
import { Loader } from '../../components/ui/Loader';

export function Classrooms() {
  const [classrooms, setClassrooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchClassrooms(page);
  }, [page]);

  const fetchClassrooms = async (pageNum: number) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/classrooms?page=${pageNum}`);
      setClassrooms(data.data || []);
      if (data.meta) {
        setTotalPages(data.meta.totalPages);
      }
    } catch (err) {
      console.error('Failed to load classrooms', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await api.post('/admin/classrooms', { name: newName.trim() });
      setNewName('');
      setShowCreate(false);
      fetchClassrooms(page);
    } catch (err) {
      console.error('Failed to create classroom', err);
    } finally {
      setCreating(false);
    }
  };
  if (loading && classrooms.length === 0) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-y-auto w-full">
        <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6 relative h-full">
          <div className="flex justify-between items-center mb-2 shrink-0 bg-surface-container-low border border-outline-variant p-6 rounded-2xl shadow-sm animate-pulse">
            <div>
              <div className="h-8 w-48 bg-surface-container-highest rounded mb-2"></div>
              <div className="h-4 w-72 bg-surface-container-highest rounded"></div>
            </div>
            <div className="h-10 w-40 bg-surface-container-highest rounded-xl"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-surface-container-low border border-outline-variant rounded-2xl p-6 flex flex-col shadow-sm h-52">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-surface-container-highest"></div>
                  <div className="h-8 w-8 bg-surface-container-highest rounded-xl"></div>
                </div>
                
                <div className="h-6 w-3/4 bg-surface-container-highest rounded mb-2"></div>
                <div className="h-4 w-32 bg-surface-container-highest rounded mb-6"></div>

                <div className="mt-auto pt-5 border-t border-outline-variant flex justify-between items-center">
                  <div className="h-5 w-24 bg-surface-container-highest rounded"></div>
                  <div className="h-5 w-20 bg-surface-container-highest rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }






  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto w-full">
      <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6 relative h-full">
      <div className="flex justify-between items-center mb-2 shrink-0 bg-surface-container-low border border-outline-variant  p-6 rounded-2xl shadow-sm">
        <div>
          <h1 className="font-headline-lg font-extrabold text-on-surface mb-2 flex items-center gap-2">
            <Users className="text-tertiary" /> Classrooms
          </h1>
          <p className="text-on-surface-variant font-body-md">Organize students into logical groups for targeted contests.</p>
        </div>
        <button 
          onClick={() => setShowCreate(true)}
          className="bg-primary text-on-primary px-5 py-2.5 rounded-xl font-label-caps flex items-center gap-2 hover:bg-primary-container transition-colors shadow-md"
        >
          <Plus size={18} /> New Classroom
        </button>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="mb-2 bg-surface-container-low  border border-outline-variant rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-on-surface mb-4">Create New Classroom</h3>
          <form onSubmit={handleCreate} className="flex gap-3">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Classroom name (e.g. CS101 - Intro to Algorithms)"
              className="flex-1 px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl focus:ring-2 focus:ring-primary focus:border-primary outline-none text-on-surface transition-all"
              required
            />
            <button type="submit" disabled={creating} className="bg-primary text-on-primary px-6 py-3 rounded-xl font-bold hover:bg-primary-container transition-colors shadow-sm">
              {creating ? 'Creating...' : 'Create'}
            </button>
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-3 text-on-surface-variant hover:text-on-surface transition-colors font-semibold">
              Cancel
            </button>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classrooms.map((classroom) => (
          <div key={classroom.id} className="bg-surface-container-low  border border-outline-variant rounded-2xl p-6 flex flex-col group hover:border-outline-variant hover:bg-surface-container-low transition-all shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <div className="w-14 h-14 rounded-2xl bg-tertiary/20 text-tertiary border border-tertiary/30 flex items-center justify-center font-extrabold text-xl shadow-lg">
                {classroom.name?.substring(0, 2).toUpperCase() || 'C'}
              </div>
              <button className="text-on-surface-variant hover:text-on-surface opacity-0 group-hover:opacity-100 transition-opacity p-2 hover:bg-surface-variant rounded-xl">
                <MoreVertical size={18} />
              </button>
            </div>
            
            <h3 className="font-headline-sm font-bold text-on-surface mb-1">{classroom.name}</h3>
            <p className="text-on-surface-variant font-code-sm mb-6">Code: <span className="text-primary font-bold">{classroom.inviteCode}</span></p>

            <div className="mt-auto pt-5 border-t border-outline-variant flex justify-between items-center">
              <span className="font-body-sm text-on-surface-variant flex items-center gap-2 font-semibold">
                <Users size={18} className="text-tertiary" /> {classroom._count?.members || classroom.membersCount || 0} Members
              </span>
              <button className="text-primary hover:text-primary/80 font-body-sm font-bold flex items-center gap-1.5 transition-colors">
                <UserPlus size={16} /> Manage
              </button>
            </div>
          </div>
        ))}
        {classrooms.length === 0 && !loading && (
          <div className="col-span-full py-16 text-center text-on-surface-variant border border-dashed border-outline-variant rounded-2xl bg-surface-container-low ">
            No classrooms yet. Create your first one!
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between bg-surface-container-low  border border-outline-variant p-4 rounded-2xl shadow-sm">
          <p className="text-sm text-on-surface-variant">
            Page <span className="font-bold text-on-surface">{page}</span> of <span className="font-bold text-on-surface">{totalPages}</span>
          </p>
          <div className="flex gap-2">
            <button 
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2.5 rounded-xl bg-surface-variant text-on-surface disabled:opacity-50 hover:bg-surface-container-high transition-colors shadow-sm"
            >
              <ChevronLeft size={20} />
            </button>
            <button 
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2.5 rounded-xl bg-surface-variant text-on-surface disabled:opacity-50 hover:bg-surface-container-high transition-colors shadow-sm"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

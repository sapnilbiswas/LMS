import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Users, Plus, UserPlus, MoreVertical, ChevronLeft, ChevronRight } from 'lucide-react';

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

  return (
    <div className="p-8 flex flex-col h-full">
      <div className="flex justify-between items-end mb-8 shrink-0">
        <div>
          <h1 className="font-headline-lg font-bold text-on-background mb-2 flex items-center gap-2">
            <Users className="text-primary" /> Classrooms
          </h1>
          <p className="text-on-surface-variant font-body-md">Organize students into logical groups for targeted contests.</p>
        </div>
        <button 
          onClick={() => setShowCreate(true)}
          className="bg-primary text-on-primary px-4 py-2 rounded-lg font-label-caps flex items-center gap-2 hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus size={16} /> New Classroom
        </button>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="mb-6 bg-surface border border-outline-variant rounded-xl p-6">
          <h3 className="font-bold text-on-surface mb-4">Create New Classroom</h3>
          <form onSubmit={handleCreate} className="flex gap-3">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Classroom name (e.g. CS101 - Intro to Algorithms)"
              className="flex-1 px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none text-on-surface"
              required
            />
            <button type="submit" disabled={creating} className="bg-primary text-on-primary px-6 py-2 rounded-lg font-bold hover:bg-primary/90 transition-colors">
              {creating ? 'Creating...' : 'Create'}
            </button>
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-on-surface-variant hover:text-on-surface transition-colors">
              Cancel
            </button>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classrooms.map((classroom) => (
          <div key={classroom.id} className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col group hover:border-primary transition-colors">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-lg">
                {classroom.name.substring(0, 2)}
              </div>
              <button className="text-on-surface-variant hover:text-on-surface opacity-0 group-hover:opacity-100 transition-opacity p-1">
                <MoreVertical size={18} />
              </button>
            </div>
            
            <h3 className="font-headline-sm font-bold text-on-surface mb-1">{classroom.name}</h3>
            <p className="text-on-surface-variant font-code-sm mb-6">Code: {classroom.inviteCode}</p>

            <div className="mt-auto pt-4 border-t border-outline-variant/50 flex justify-between items-center">
              <span className="font-body-sm text-on-surface-variant flex items-center gap-2">
                <Users size={16} /> {classroom._count?.members || classroom.membersCount || 0} Members
              </span>
              <button className="text-primary hover:underline font-body-sm font-semibold flex items-center gap-1">
                <UserPlus size={14} /> Manage
              </button>
            </div>
          </div>
        ))}
        {classrooms.length === 0 && !loading && (
          <div className="col-span-full py-12 text-center text-on-surface-variant border border-dashed border-outline-variant rounded-xl bg-surface">
            No classrooms yet. Create your first one!
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-between bg-surface border border-outline-variant p-4 rounded-xl">
          <p className="text-sm text-on-surface-variant">
            Page <span className="font-bold text-on-surface">{page}</span> of <span className="font-bold text-on-surface">{totalPages}</span>
          </p>
          <div className="flex gap-2">
            <button 
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 rounded-lg bg-surface-variant text-on-surface disabled:opacity-50 hover:bg-surface-container-high transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <button 
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2 rounded-lg bg-surface-variant text-on-surface disabled:opacity-50 hover:bg-surface-container-high transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

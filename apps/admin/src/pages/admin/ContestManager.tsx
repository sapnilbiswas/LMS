import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Trophy, Plus, Settings, Play, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';

export function ContestManager() {
  const [contests, setContests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Creation modal states
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [scoringMode, setScoringMode] = useState<'ICPC' | 'POINTS'>('ICPC');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchContests();
  }, []);

  const fetchContests = async () => {
    try {
      const { data } = await api.get('/admin/contests');
      setContests(data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startTime || !endTime) {
      setError('Title, start time, and end time are required.');
      return;
    }
    setCreating(true);
    setError('');
    try {
      await api.post('/admin/contests', {
        title: title.trim(),
        description: description.trim() || undefined,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        scoringMode,
        isPublic: true
      });
      // Reset state
      setTitle('');
      setDescription('');
      setStartTime('');
      setEndTime('');
      setScoringMode('ICPC');
      setIsPublic(true);
      setClassroomId('');
      setShowCreate(false);
      fetchContests();
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error?.message || 'Failed to create contest');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="p-8 flex flex-col h-full relative">
      <div className="flex justify-between items-end mb-8 shrink-0">
        <div>
          <h1 className="font-headline-lg font-bold text-on-background mb-2 flex items-center gap-2">
            <Trophy className="text-tertiary" /> Contests
          </h1>
          <p className="text-on-surface-variant font-body-md">Create and manage institutional coding competitions.</p>
        </div>
        <button 
          onClick={() => {
            setError('');
            setShowCreate(true);
          }}
          className="bg-primary text-on-primary px-4 py-2 rounded-lg font-label-caps flex items-center gap-2 hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus size={16} /> Create Contest
        </button>
      </div>

      {/* Modern Dialog Modal Overlay */}
      {showCreate && (
        <div className="fixed inset-0 bg-[#000]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-outline-variant rounded-2xl max-w-2xl w-full p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-headline-sm font-bold text-on-surface flex items-center gap-2">
                <Trophy size={20} className="text-tertiary" /> Create New Contest
              </h3>
              <button 
                onClick={() => setShowCreate(false)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-full hover:bg-surface-variant/40 transition-all"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mb-4 bg-error-container text-on-error-container p-3 rounded-lg text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Contest Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Weekly Code Arena #4"
                  className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Description (Optional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detailed instructions or rules for competitors..."
                  className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface h-20 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Start Time</label>
                  <input
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">End Time</label>
                  <input
                    type="datetime-local"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Scoring Mode</label>
                <select
                  value={scoringMode}
                  onChange={(e: any) => setScoringMode(e.target.value)}
                  className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface"
                >
                  <option value="ICPC">ICPC (Time-penalty based)</option>
                  <option value="POINTS">POINTS (Absolute score)</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-outline-variant/40">
                <button 
                  type="button" 
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 text-on-surface-variant hover:text-on-surface transition-colors text-sm font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={creating}
                  className="bg-primary text-on-primary hover:bg-primary/90 px-6 py-2 rounded-lg font-bold transition-colors text-sm shadow-md"
                >
                  {creating ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {contests.map((contest) => (
          <div key={contest.id} className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col hover:border-outline transition-colors">
            <div className="flex justify-between items-start mb-4">
              <span className={`inline-flex items-center px-2 py-1 rounded font-label-caps text-[10px] ${
                contest.status === 'ACTIVE' ? 'bg-[green]/10 text-[green]' :
                contest.status === 'UPCOMING' ? 'bg-tertiary-container/30 text-tertiary' :
                'bg-surface-variant text-on-surface-variant'
              }`}>
                {contest.status}
              </span>
              <button className="text-on-surface-variant hover:text-on-surface">
                <Settings size={18} />
              </button>
            </div>
            
            <h3 className="font-headline-sm font-bold text-on-surface mb-2">{contest.title}</h3>
            <div className="flex items-center gap-2 text-on-surface-variant font-body-sm mb-6">
              <Calendar size={14} />
              {new Date(contest.startTime).toLocaleDateString()}
            </div>

            <div className="mt-auto pt-4 border-t border-outline-variant/50 flex gap-3">
              <Link 
                to={`/admin/contests/${contest.id}/monitor`}
                className="flex-1 text-center py-2 bg-surface-variant text-on-surface hover:bg-surface-container-high rounded-lg font-body-sm font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <Play size={16} className="text-tertiary" /> Live Monitor
              </Link>
            </div>
          </div>
        ))}
        {contests.length === 0 && !loading && (
          <div className="col-span-full py-12 text-center text-on-surface-variant border border-dashed border-outline-variant rounded-xl bg-surface">
            No contests scheduled. Create your first competition!
          </div>
        )}
      </div>
    </div>
  );
}

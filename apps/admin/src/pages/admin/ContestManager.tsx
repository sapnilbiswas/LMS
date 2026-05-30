import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Trophy, Plus, Settings, Play, Calendar, Trash2, List } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export function ContestManager() {
  const { user } = useAuth();
  const [contests, setContests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Creation modal states
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [scoringMode, setScoringMode] = useState<'ICPC' | 'POINTS'>('ICPC');
  const [visibility, setVisibility] = useState<'GLOBAL' | 'INSTITUTION'>('INSTITUTION');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  // Manage Problems Modal states
  const [showManageProblems, setShowManageProblems] = useState(false);
  const [selectedContest, setSelectedContest] = useState<any>(null);
  const [contestProblems, setContestProblems] = useState<any[]>([]);
  const [availableProblems, setAvailableProblems] = useState<any[]>([]);
  
  const [newProblemId, setNewProblemId] = useState('');
  const [newProblemLabel, setNewProblemLabel] = useState('');
  const [newProblemPoints, setNewProblemPoints] = useState<number | string>(100);
  const [managing, setManaging] = useState(false);
  const [manageError, setManageError] = useState('');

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
        isPublic: visibility === 'INSTITUTION',
        isGlobal: visibility === 'GLOBAL'
      });
      // Reset state
      setTitle('');
      setDescription('');
      setStartTime('');
      setEndTime('');
      setScoringMode('ICPC');
      setVisibility('INSTITUTION');
      setShowCreate(false);
      fetchContests();
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error?.message || 'Failed to create contest');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteContest = async (contestId: string) => {
    if (!window.confirm('Are you sure you want to delete this contest? This action cannot be undone.')) {
      return;
    }
    
    try {
      await api.delete(`/admin/contests/${contestId}`);
      fetchContests();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.error?.message || 'Failed to delete contest');
    }
  };

  const openManageProblems = async (contest: any) => {
    setSelectedContest(contest);
    setShowManageProblems(true);
    setManageError('');
    setContestProblems([]);
    setAvailableProblems([]);
    
    try {
      const { data: cpData } = await api.get(`/admin/contests/${contest.id}/problems`);
      setContestProblems(cpData.data || []);
      
      const { data: apData } = await api.get(`/admin/problems`);
      setAvailableProblems(Array.isArray(apData) ? apData : (apData.data || []));
    } catch (err: any) {
      console.error(err);
      setManageError('Failed to load problems');
    }
  };

  const handleAddProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProblemId || !newProblemLabel) return;
    
    setManaging(true);
    setManageError('');
    try {
      await api.post(`/admin/contests/${selectedContest.id}/problems`, {
        problemId: newProblemId,
        label: newProblemLabel.toUpperCase(),
        points: Number(newProblemPoints),
        ordering: contestProblems.length + 1
      });
      
      const { data: cpData } = await api.get(`/admin/contests/${selectedContest.id}/problems`);
      setContestProblems(cpData.data || []);
      
      setNewProblemId('');
      setNewProblemLabel('');
      setNewProblemPoints(100);
      
      fetchContests();
    } catch (err: any) {
      console.error(err);
      setManageError(typeof err.response?.data?.error?.message === 'string' ? err.response?.data?.error?.message : 'Failed to attach problem');
    } finally {
      setManaging(false);
    }
  };

  const handleRemoveProblem = async (problemId: string) => {
    setManaging(true);
    setManageError('');
    try {
      await api.delete(`/admin/contests/${selectedContest.id}/problems/${problemId}`);
      
      const { data: cpData } = await api.get(`/admin/contests/${selectedContest.id}/problems`);
      setContestProblems(cpData.data || []);
      fetchContests();
    } catch (err: any) {
      console.error(err);
      setManageError(typeof err.response?.data?.error?.message === 'string' ? err.response?.data?.error?.message : 'Failed to remove problem');
    } finally {
      setManaging(false);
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <div>
                  <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Visibility</label>
                  <select
                    value={visibility}
                    onChange={(e: any) => setVisibility(e.target.value)}
                    className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface"
                  >
                    <option value="INSTITUTION">Institution Only (Your College)</option>
                    <option value="GLOBAL">Global (All Students)</option>
                  </select>
                </div>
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

      {/* Manage Problems Modal */}
      {showManageProblems && selectedContest && (
        <div className="fixed inset-0 bg-[#000]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-outline-variant rounded-2xl max-w-3xl w-full p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 overflow-y-auto max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center mb-6 shrink-0">
              <div>
                <h3 className="font-headline-sm font-bold text-on-surface flex items-center gap-2">
                  <List size={20} className="text-tertiary" /> Manage Questions
                </h3>
                <p className="text-on-surface-variant font-body-sm mt-1">{selectedContest.title}</p>
              </div>
              <button 
                onClick={() => setShowManageProblems(false)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-full hover:bg-surface-variant/40 transition-all"
              >
                ✕
              </button>
            </div>

            {manageError && (
              <div className="mb-4 shrink-0 bg-error-container text-on-error-container p-3 rounded-lg text-xs font-semibold">
                {manageError}
              </div>
            )}

            <div className="flex-1 overflow-y-auto min-h-0 space-y-6 pr-2">
              {/* Attached Problems List */}
              <div>
                <h4 className="font-label-lg font-bold text-on-surface mb-3">Attached Problems ({contestProblems.length})</h4>
                {contestProblems.length > 0 ? (
                  <div className="space-y-2">
                    {contestProblems.map((cp) => (
                      <div key={cp.id} className="flex justify-between items-center p-3 bg-surface-container-low border border-outline-variant rounded-lg">
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-primary font-mono text-lg w-6 text-center">{cp.label}</span>
                          <div>
                            <p className="font-bold text-on-surface text-sm">{cp.problem.title}</p>
                            <p className="text-on-surface-variant text-xs">{cp.points} Points • {cp.problem.difficulty}</p>
                          </div>
                        </div>
                        <button
                          disabled={managing}
                          onClick={() => handleRemoveProblem(cp.problemId)}
                          className="text-error hover:bg-error/10 p-2 rounded-lg transition-colors disabled:opacity-50"
                          title="Remove problem"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-on-surface-variant py-4 text-center border border-dashed border-outline-variant rounded-lg">
                    No problems attached yet.
                  </div>
                )}
              </div>

              {/* Add New Problem Form */}
              <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5">
                <h4 className="font-label-lg font-bold text-on-surface mb-4">Add Problem from Bank</h4>
                <form onSubmit={handleAddProblem} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-6">
                    <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Select Problem</label>
                    <select
                      value={newProblemId}
                      onChange={(e) => setNewProblemId(e.target.value)}
                      className="w-full px-3 py-2 bg-surface border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface text-sm"
                      required
                    >
                      <option value="">-- Choose a problem --</option>
                      {availableProblems
                        .filter(p => !contestProblems.some(cp => cp.problemId === p.id))
                        .map(p => (
                          <option key={p.id} value={p.id}>{p.title} ({p.difficulty})</option>
                        ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Label</label>
                    <input
                      type="text"
                      value={newProblemLabel}
                      onChange={(e) => setNewProblemLabel(e.target.value)}
                      placeholder="e.g. A"
                      className="w-full px-3 py-2 bg-surface border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface uppercase text-sm"
                      maxLength={3}
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Points</label>
                    <input
                      type="number"
                      value={newProblemPoints}
                      onChange={(e) => setNewProblemPoints(e.target.value)}
                      className="w-full px-3 py-2 bg-surface border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface text-sm"
                      min="1"
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      disabled={managing || !newProblemId}
                      className="w-full bg-primary text-on-primary hover:bg-primary/90 px-4 py-2 rounded-lg font-bold transition-colors text-sm shadow-sm disabled:opacity-50"
                    >
                      {managing ? '...' : 'Add'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
            <div className="shrink-0 pt-4 mt-4 border-t border-outline-variant/40 flex justify-end">
              <button 
                onClick={() => setShowManageProblems(false)}
                className="bg-surface-variant text-on-surface hover:bg-surface-container-high px-6 py-2 rounded-lg font-bold transition-colors text-sm"
              >
                Done
              </button>
            </div>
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
              <div className="flex gap-1">
                <button 
                  onClick={() => openManageProblems(contest)}
                  className="text-on-surface-variant hover:text-on-surface p-1.5 rounded-md hover:bg-surface-variant transition-colors"
                  title="Manage Questions"
                >
                  <Settings size={18} />
                </button>
                {(contest.createdById === user?.id || user?.role === 'SUPER_ADMIN') && (
                  <button 
                    onClick={() => handleDeleteContest(contest.id)}
                    className="text-error hover:text-error hover:bg-error/10 p-1.5 rounded-md transition-colors"
                    title="Delete Contest"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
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

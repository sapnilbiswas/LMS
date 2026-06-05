import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Trophy, Plus, Settings, Play, Calendar, Trash2, List, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export function ContestManager() {
  const { user } = useAuth();
  const [contests, setContests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Creation modal states
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [scoringMode, setScoringMode] = useState<'ICPC' | 'POINTS'>('ICPC');
  const [type, setType] = useState<'CONTEST' | 'ASSIGNMENT'>('CONTEST');
  const [visibility, setVisibility] = useState<'GLOBAL' | 'INSTITUTION'>('INSTITUTION');
  const [isProctored, setIsProctored] = useState(false);
  const [allowedLanguages, setAllowedLanguages] = useState<string[]>(['cpp', 'python', 'java', 'javascript']);
  const [allowPaste, setAllowPaste] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  // Manage Problems Modal states
  const [showManageProblems, setShowManageProblems] = useState(false);
  const [selectedContest, setSelectedContest] = useState<any>(null);
  const [contestProblems, setContestProblems] = useState<any[]>([]);
  const [availableProblems, setAvailableProblems] = useState<any[]>([]);
  const [availableProblemsMeta, setAvailableProblemsMeta] = useState({ page: 1, totalPages: 1 });
  const [availableProblemsLoading, setAvailableProblemsLoading] = useState(false);
  
  const [newProblemId, setNewProblemId] = useState('');
  const [problemSearch, setProblemSearch] = useState('');
  const [problemTag, setProblemTag] = useState('');
  const [problemDifficulty, setProblemDifficulty] = useState('');
  const [newProblemLabel, setNewProblemLabel] = useState('');
  const [newProblemPoints, setNewProblemPoints] = useState<number | string>(100);
  const [managing, setManaging] = useState(false);
  const [manageError, setManageError] = useState('');

  // Edit Contest states
  const [activeSettingsTab, setActiveSettingsTab] = useState<'details' | 'questions'>('details');
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editScoringMode, setEditScoringMode] = useState<'ICPC' | 'POINTS'>('ICPC');
  const [editType, setEditType] = useState<'CONTEST' | 'ASSIGNMENT'>('CONTEST');
  const [editVisibility, setEditVisibility] = useState<'GLOBAL' | 'INSTITUTION'>('INSTITUTION');
  const [editIsProctored, setEditIsProctored] = useState(false);
  const [editAllowedLanguages, setEditAllowedLanguages] = useState<string[]>(['cpp', 'python', 'java', 'javascript']);
  const [editAllowPaste, setEditAllowPaste] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchContests(page);
  }, [page]);

  const fetchContests = async (pageNum: number) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/contests?page=${pageNum}`);
      setContests(data.data || []);
      if (data.meta) {
        setTotalPages(data.meta.totalPages);
      }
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
        type,
        isPublic: visibility === 'INSTITUTION',
        isGlobal: visibility === 'GLOBAL',
        isProctored,
        allowedLanguages,
        allowPaste
      });
      // Reset state
      setTitle('');
      setDescription('');
      setStartTime('');
      setEndTime('');
      setScoringMode('ICPC');
      setType('CONTEST');
      setVisibility('INSTITUTION');
      setIsProctored(false);
      setAllowedLanguages(['cpp', 'python', 'java', 'javascript']);
      setAllowPaste(true);
      setShowCreate(false);
      fetchContests(page);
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
      fetchContests(page);
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.error?.message || 'Failed to delete contest');
    }
  };

  const handleUpdateContest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim() || !editStartTime || !editEndTime) {
      setManageError('Title, start time, and end time are required.');
      return;
    }
    setUpdating(true);
    setManageError('');
    try {
      await api.patch(`/admin/contests/${selectedContest.id}`, {
        title: editTitle.trim(),
        description: editDescription.trim() || undefined,
        startTime: new Date(editStartTime).toISOString(),
        endTime: new Date(editEndTime).toISOString(),
        scoringMode: editScoringMode,
        type: editType,
        isPublic: editVisibility === 'INSTITUTION',
        isGlobal: editVisibility === 'GLOBAL',
        isProctored: editIsProctored,
        allowedLanguages: editAllowedLanguages,
        allowPaste: editAllowPaste
      });
      fetchContests(page);
      setManageError('Contest updated successfully.');
      setTimeout(() => setManageError(''), 3000);
    } catch (err: any) {
      console.error(err);
      setManageError(err.response?.data?.error?.message || 'Failed to update contest');
    } finally {
      setUpdating(false);
    }
  };

  const openManageProblems = async (contest: any) => {
    setSelectedContest(contest);
    setActiveSettingsTab('details');
    setEditTitle(contest.title);
    setEditDescription(contest.description || '');
    // format to YYYY-MM-DDThh:mm
    const toLocalISO = (dateStr: string) => {
      const d = new Date(dateStr);
      return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    };
    setEditStartTime(toLocalISO(contest.startTime));
    setEditEndTime(toLocalISO(contest.endTime));
    setEditScoringMode(contest.scoringMode);
    setEditType(contest.type || 'CONTEST');
    setEditVisibility(contest.isGlobal ? 'GLOBAL' : 'INSTITUTION');
    setEditIsProctored(contest.isProctored || false);
    setEditAllowedLanguages(contest.allowedLanguages || ['cpp', 'python', 'java', 'javascript']);
    setEditAllowPaste(contest.allowPaste !== undefined ? contest.allowPaste : true);

    setShowManageProblems(true);
    setManageError('');
    setContestProblems([]);
    setAvailableProblems([]);
    
    try {
      const { data: cpData } = await api.get(`/admin/contests/${contest.id}/problems`);
      setContestProblems(cpData.data || []);
      
      // Reset filters and fetch page 1
      setProblemSearch('');
      setProblemTag('');
      setProblemDifficulty('');
      fetchAvailableProblems(1, '', '', '');
    } catch (err: any) {
      console.error(err);
      setManageError('Failed to load problems');
    }
  };

  const fetchAvailableProblems = async (page: number, q: string, tag: string, difficulty: string) => {
    setAvailableProblemsLoading(true);
    try {
      let url = `/admin/problems?page=${page}`;
      if (q) url += `&q=${encodeURIComponent(q)}`;
      if (tag) url += `&tag=${encodeURIComponent(tag)}`;
      if (difficulty) url += `&difficulty=${encodeURIComponent(difficulty)}`;
      
      const { data: apData } = await api.get(url);
      setAvailableProblems(apData.data || []);
      if (apData.meta) {
        setAvailableProblemsMeta({ page: apData.meta.page, totalPages: apData.meta.totalPages });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAvailableProblemsLoading(false);
    }
  };

  // Debounced fetch for filters
  useEffect(() => {
    if (showManageProblems && activeSettingsTab === 'questions') {
      const timer = setTimeout(() => {
        fetchAvailableProblems(1, problemSearch, problemTag, problemDifficulty);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [problemSearch, problemTag, problemDifficulty, showManageProblems, activeSettingsTab]);

  const handleAddProblem = async (problemId: string) => {
    if (managing) return;
    
    const labelToUse = newProblemLabel || String.fromCharCode(65 + contestProblems.length);
    const pointsToUse = Number(newProblemPoints) || 100;

    setManaging(true);
    setManageError('');
    try {
      await api.post(`/admin/contests/${selectedContest.id}/problems`, {
        problemId: problemId,
        label: labelToUse.toUpperCase(),
        points: pointsToUse,
        ordering: contestProblems.length + 1
      });
      
      const { data: cpData } = await api.get(`/admin/contests/${selectedContest.id}/problems`);
      setContestProblems(cpData.data || []);
      
      setNewProblemLabel(String.fromCharCode(65 + (cpData.data?.length || 0)));
      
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
      fetchContests(page);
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
                  <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Event Type</label>
                  <select
                    value={type}
                    onChange={(e: any) => setType(e.target.value)}
                    className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface"
                  >
                    <option value="CONTEST">Contest</option>
                    <option value="ASSIGNMENT">Assignment</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

              <div className="flex items-center gap-3 bg-[#1f2937] p-4 rounded-xl border border-[#374151]">
                <input
                  type="checkbox"
                  id="isProctored"
                  checked={isProctored}
                  onChange={(e) => setIsProctored(e.target.checked)}
                  className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-primary focus:ring-primary focus:ring-offset-gray-800"
                />
                <div>
                  <label htmlFor="isProctored" className="block text-sm font-bold text-white mb-1">
                    Enable Proctoring
                  </label>
                  <p className="text-xs text-gray-400">
                    Enforce fullscreen, monitor tab switching, and automatically apply penalties for violations.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">Allowed Languages</label>
                <div className="flex flex-wrap gap-4 bg-surface-container-low p-4 rounded-xl border border-outline-variant">
                  {['cpp', 'python', 'java', 'javascript'].map((lang) => (
                    <label key={lang} className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="checkbox"
                        checked={allowedLanguages.includes(lang)}
                        onChange={(e) => {
                          if (e.target.checked) setAllowedLanguages(prev => [...prev, lang]);
                          else setAllowedLanguages(prev => prev.filter(l => l !== lang));
                        }}
                        className="w-4 h-4 rounded text-primary focus:ring-primary bg-surface"
                      />
                      <span className="text-sm font-bold text-on-surface uppercase">{lang === 'cpp' ? 'C++ 17' : lang === 'javascript' ? 'Node.js' : lang}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3 bg-surface-container-low p-4 rounded-xl border border-outline-variant">
                <input
                  type="checkbox"
                  id="allowPaste"
                  checked={allowPaste}
                  onChange={(e) => setAllowPaste(e.target.checked)}
                  className="w-5 h-5 rounded text-primary focus:ring-primary bg-surface"
                />
                <div>
                  <label htmlFor="allowPaste" className="block text-sm font-bold text-on-surface mb-1">
                    Allow Code Pasting
                  </label>
                  <p className="text-xs text-on-surface-variant">
                    If disabled, students will be blocked from pasting code into the editor.
                  </p>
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
            <div className="flex justify-between items-center mb-4 shrink-0">
              <div>
                <h3 className="font-headline-sm font-bold text-on-surface flex items-center gap-2">
                  <Settings size={20} className="text-tertiary" /> Contest Settings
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

            <div className="flex gap-4 border-b border-outline-variant mb-6 shrink-0">
              <button
                className={`pb-2 px-1 text-sm font-bold transition-colors ${activeSettingsTab === 'details' ? 'text-primary border-b-2 border-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
                onClick={() => setActiveSettingsTab('details')}
              >
                General Settings
              </button>
              <button
                className={`pb-2 px-1 text-sm font-bold transition-colors ${activeSettingsTab === 'questions' ? 'text-primary border-b-2 border-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
                onClick={() => setActiveSettingsTab('questions')}
              >
                Questions
              </button>
            </div>

            {manageError && (
              <div className={`mb-4 shrink-0 p-3 rounded-lg text-xs font-semibold ${manageError === 'Contest updated successfully.' ? 'bg-[green]/10 text-[green]' : 'bg-error-container text-on-error-container'}`}>
                {manageError}
              </div>
            )}

            <div className="flex-1 overflow-y-auto min-h-0 space-y-6 pr-2">
              {activeSettingsTab === 'details' && (
                <form id="update-contest-form" onSubmit={handleUpdateContest} className="space-y-4 pb-4">
                  <div>
                    <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Contest Title</label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Description</label>
                    <textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface h-20 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Start Time</label>
                      <input
                        type="datetime-local"
                        value={editStartTime}
                        onChange={(e) => setEditStartTime(e.target.value)}
                        className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">End Time</label>
                      <input
                        type="datetime-local"
                        value={editEndTime}
                        onChange={(e) => setEditEndTime(e.target.value)}
                        className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Scoring Mode</label>
                      <select
                        value={editScoringMode}
                        onChange={(e: any) => setEditScoringMode(e.target.value)}
                        className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface"
                      >
                        <option value="ICPC">ICPC (Time-penalty based)</option>
                        <option value="POINTS">POINTS (Absolute score)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Event Type</label>
                      <select
                        value={editType}
                        onChange={(e: any) => setEditType(e.target.value)}
                        className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface"
                      >
                        <option value="CONTEST">Contest</option>
                        <option value="ASSIGNMENT">Assignment</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Visibility</label>
                      <select
                        value={editVisibility}
                        onChange={(e: any) => setEditVisibility(e.target.value)}
                        className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface"
                      >
                        <option value="INSTITUTION">Institution Only (Your College)</option>
                        <option value="GLOBAL">Global (All Students)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-[#1f2937] p-4 rounded-xl border border-[#374151]">
                    <input
                      type="checkbox"
                      id="editIsProctored"
                      checked={editIsProctored}
                      onChange={(e) => setEditIsProctored(e.target.checked)}
                      className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-primary focus:ring-primary focus:ring-offset-gray-800"
                    />
                    <div>
                      <label htmlFor="editIsProctored" className="block text-sm font-bold text-white mb-1">
                        Enable Proctoring
                      </label>
                      <p className="text-xs text-gray-400">
                        Enforce fullscreen, monitor tab switching, and automatically apply penalties for violations.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">Allowed Languages</label>
                    <div className="flex flex-wrap gap-4 bg-surface-container-low p-4 rounded-xl border border-outline-variant">
                      {['cpp', 'python', 'java', 'javascript'].map((lang) => (
                        <label key={lang} className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="checkbox"
                            checked={editAllowedLanguages.includes(lang)}
                            onChange={(e) => {
                              if (e.target.checked) setEditAllowedLanguages(prev => [...prev, lang]);
                              else setEditAllowedLanguages(prev => prev.filter(l => l !== lang));
                            }}
                            className="w-4 h-4 rounded text-primary focus:ring-primary bg-surface"
                          />
                          <span className="text-sm font-bold text-on-surface uppercase">{lang === 'cpp' ? 'C++ 17' : lang === 'javascript' ? 'Node.js' : lang}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-surface-container-low p-4 rounded-xl border border-outline-variant">
                    <input
                      type="checkbox"
                      id="editAllowPaste"
                      checked={editAllowPaste}
                      onChange={(e) => setEditAllowPaste(e.target.checked)}
                      className="w-5 h-5 rounded text-primary focus:ring-primary bg-surface"
                    />
                    <div>
                      <label htmlFor="editAllowPaste" className="block text-sm font-bold text-on-surface mb-1">
                        Allow Code Pasting
                      </label>
                      <p className="text-xs text-on-surface-variant">
                        If disabled, students will be blocked from pasting code into the editor.
                      </p>
                    </div>
                  </div>

                </form>
              )}

              {activeSettingsTab === 'questions' && (
                <>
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

              {/* Add New Problem Section */}
              <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-label-lg font-bold text-on-surface">Problem Bank</h4>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Next Label:</label>
                      <input
                        type="text"
                        value={newProblemLabel || String.fromCharCode(65 + contestProblems.length)}
                        onChange={(e) => setNewProblemLabel(e.target.value)}
                        className="w-16 px-2 py-1 bg-surface border border-outline-variant rounded-md focus:ring-2 focus:ring-primary outline-none text-on-surface uppercase text-xs text-center font-mono"
                        maxLength={3}
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Points:</label>
                      <input
                        type="number"
                        value={newProblemPoints}
                        onChange={(e) => setNewProblemPoints(e.target.value)}
                        className="w-20 px-2 py-1 bg-surface border border-outline-variant rounded-md focus:ring-2 focus:ring-primary outline-none text-on-surface text-xs text-center"
                        min="1"
                      />
                    </div>
                  </div>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input 
                    type="text" 
                    placeholder="Search by ID or Title..." 
                    value={problemSearch}
                    onChange={(e) => setProblemSearch(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface text-sm"
                  />
                  <input 
                    type="text" 
                    placeholder="Filter by Tag..." 
                    value={problemTag}
                    onChange={(e) => setProblemTag(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface text-sm"
                  />
                  <select
                    value={problemDifficulty}
                    onChange={(e) => setProblemDifficulty(e.target.value)}
                    className="w-full px-3 py-2 bg-surface border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-on-surface text-sm"
                  >
                    <option value="">Any Difficulty</option>
                    <option value="EASY">Easy</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>
                  </select>
                </div>

                {/* Available Problems List */}
                <div className="border border-outline-variant rounded-lg overflow-hidden flex flex-col mt-2">
                  <div className="max-h-60 overflow-y-auto">
                    {availableProblemsLoading ? (
                      <div className="p-8 text-center text-on-surface-variant text-sm">Loading problems...</div>
                    ) : availableProblems.length === 0 ? (
                      <div className="p-8 text-center text-on-surface-variant text-sm">No problems found matching criteria.</div>
                    ) : (
                      <table className="w-full text-left text-sm">
                        <thead className="bg-surface-container-low sticky top-0">
                          <tr>
                            <th className="px-4 py-2 font-bold text-on-surface-variant w-16">ID</th>
                            <th className="px-4 py-2 font-bold text-on-surface-variant">Title</th>
                            <th className="px-4 py-2 font-bold text-on-surface-variant">Difficulty</th>
                            <th className="px-4 py-2 font-bold text-on-surface-variant text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-variant/40 bg-surface">
                          {availableProblems.map(p => {
                            const isAttached = contestProblems.some(cp => cp.problemId === p.id);
                            return (
                              <tr key={p.id} className="hover:bg-surface-container-low transition-colors">
                                <td className="px-4 py-3 font-mono text-xs text-on-surface-variant">{p.displayId}</td>
                                <td className="px-4 py-3 font-semibold text-on-surface">{p.title}</td>
                                <td className="px-4 py-3">
                                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                                    p.difficulty === 'EASY' ? 'bg-[green]/10 text-[green]' :
                                    p.difficulty === 'MEDIUM' ? 'bg-[orange]/10 text-[orange]' :
                                    'bg-[red]/10 text-[red]'
                                  }`}>{p.difficulty}</span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  {isAttached ? (
                                    <span className="text-xs font-bold text-tertiary px-3">Attached</span>
                                  ) : (
                                    <button
                                      onClick={() => handleAddProblem(p.id)}
                                      disabled={managing}
                                      className="bg-primary/10 text-primary hover:bg-primary/20 px-3 py-1 rounded text-xs font-bold transition-colors disabled:opacity-50"
                                    >
                                      Add
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                  
                  {/* Pagination */}
                  {availableProblemsMeta.totalPages > 1 && (
                    <div className="bg-surface-container-low border-t border-outline-variant p-2 flex justify-between items-center shrink-0">
                      <span className="text-xs font-semibold text-on-surface-variant ml-2">
                        Page {availableProblemsMeta.page} of {availableProblemsMeta.totalPages}
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => fetchAvailableProblems(Math.max(1, availableProblemsMeta.page - 1), problemSearch, problemTag, problemDifficulty)}
                          disabled={availableProblemsMeta.page === 1}
                          className="p-1 rounded bg-surface hover:bg-surface-variant disabled:opacity-50 transition-colors text-on-surface"
                        >
                          <ChevronLeft size={16} />
                        </button>
                        <button
                          onClick={() => fetchAvailableProblems(Math.min(availableProblemsMeta.totalPages, availableProblemsMeta.page + 1), problemSearch, problemTag, problemDifficulty)}
                          disabled={availableProblemsMeta.page === availableProblemsMeta.totalPages}
                          className="p-1 rounded bg-surface hover:bg-surface-variant disabled:opacity-50 transition-colors text-on-surface"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              </>
              )}
            </div>
            <div className="shrink-0 pt-4 mt-4 border-t border-outline-variant/40 flex justify-end gap-3">
              <button 
                onClick={() => setShowManageProblems(false)}
                className="bg-surface-variant text-on-surface hover:bg-surface-container-high px-6 py-2 rounded-lg font-bold transition-colors text-sm"
              >
                Close
              </button>
              {activeSettingsTab === 'details' && (
                <button 
                  form="update-contest-form"
                  type="submit" 
                  disabled={updating}
                  className="bg-primary text-on-primary hover:bg-primary/90 px-6 py-2 rounded-lg font-bold transition-colors text-sm shadow-md"
                >
                  {updating ? 'Saving...' : 'Save Changes'}
                </button>
              )}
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
              {contest.type === 'ASSIGNMENT' && (
                <span className="inline-flex items-center ml-2 px-2 py-1 rounded font-label-caps text-[10px] bg-secondary-container/30 text-secondary">
                  ASSIGNMENT
                </span>
              )}
              <div className="flex gap-1 ml-auto">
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

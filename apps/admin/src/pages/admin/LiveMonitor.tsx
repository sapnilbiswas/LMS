import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Activity, Users, AlertTriangle, Trophy, List, ActivitySquare, Code, X, Download } from 'lucide-react';
import { api } from '../../api/axios';
import toast from 'react-hot-toast';

type Tab = 'stream' | 'leaderboard' | 'submissions' | 'participants';

export function LiveMonitor() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState<Tab>('stream');
  
  const [logs, setLogs] = useState<any[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [participants, setParticipants] = useState<any[]>([]);
  
  const [viewingCode, setViewingCode] = useState<string | null>(null);
  const [contest, setContest] = useState<any>(null);
  const [problems, setProblems] = useState<any[]>([]);

  const fetchData = async () => {
    try {
      const [contestRes, leadRes, subRes, partRes, probRes] = await Promise.all([
        api.get(`/admin/contests/${id}`),
        api.get(`/admin/contests/${id}/leaderboard`),
        api.get(`/admin/contests/${id}/submissions`),
        api.get(`/admin/contests/${id}/participants`),
        api.get(`/admin/contests/${id}/problems`)
      ]);

      const contestData = contestRes.data;
      setContest(contestData);
      
      let proctorEvents: any[] = [];
      if (contestData.type !== 'ASSIGNMENT') {
        const proctorRes = await api.get(`/admin/contests/${id}/proctor`);
        proctorEvents = proctorRes.data.map((l: any) => ({
          id: l.id,
          time: new Date(l.createdAt).toLocaleTimeString(),
          type: 'PROCTOR',
          user: l.user?.email || 'Unknown',
          message: l.type + ' ' + (l.meta ? JSON.stringify(l.meta) : '')
        }));
      } else {
        setActiveTab(prev => prev === 'stream' ? 'leaderboard' : prev);
      }

      const subEvents = subRes.data.map((s: any) => ({
        id: s.id,
        time: new Date(s.createdAt).toLocaleTimeString(),
        type: 'SUBMISSION',
        user: s.user?.email || 'Unknown',
        message: `Verdict: ${s.verdict} on "${s.problem?.title}"`
      }));

      const combined = [...proctorEvents, ...subEvents].sort((a, b) => b.id.localeCompare(a.id));
      setLogs(combined);
      setLeaderboard(leadRes.data);
      setSubmissions(subRes.data);
      setParticipants(partRes.data);
      setProblems(probRes.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
    const intv = setInterval(fetchData, 5000);
    return () => clearInterval(intv);
  }, [id]);

  const fetchCode = async (subId: string) => {
    try {
      const res = await api.get(`/admin/submissions/${subId}/code`);
      setViewingCode(res.data.code);
    } catch (err) {
      console.error(err);
      alert('Failed to fetch code');
    }
  };

  const handleRevokeTermination = async (userId: string) => {
    if (!window.confirm('Are you sure you want to allow this user to rejoin the contest?')) return;
    try {
      await api.post(`/admin/contests/${id}/rejoin/${userId}`);
      toast.success('Access restored for user');
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Failed to restore access');
    }
  };

  const handleRevokeSubmission = async (userId: string) => {
    if (!window.confirm('Are you sure you want to unlock this contest for the user?')) return;
    try {
      await api.post(`/admin/contests/${id}/unsubmit/${userId}`);
      toast.success('Submission revoked successfully');
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Failed to revoke submission');
    }
  };

  const handleExtraTime = async (userId: string) => {
    const mins = window.prompt('Enter extra time to allocate (in minutes):', '10');
    if (!mins || isNaN(Number(mins)) || Number(mins) < 0) {
      alert('Please enter a valid positive number (min 0) for extra time.');
      return;
    }
    try {
      await api.post(`/admin/contests/${id}/extra-time/${userId}`, { minutes: Number(mins) });
      fetchData();
      alert(`Successfully allocated ${mins} minutes to the user.`);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to allocate extra time');
    }
  };

  const handleDownloadCsv = async () => {
    try {
      const toastId = toast.loading('Generating CSV...');
      const response = await api.get(`/admin/contests/${id}/leaderboard/csv`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `contest_${id}_leaderboard.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      toast.success('CSV Downloaded', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('Failed to download CSV');
    }
  };

  return (
    <div className="flex flex-col h-full bg-background relative">
      <header className="shrink-0 p-6 border-b border-outline-variant bg-surface flex justify-between items-center">
        <div>
          <Link to="/admin/contests" className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors mb-2 font-body-sm w-fit">
            <ArrowLeft size={16} /> Back to Contests
          </Link>
          <h1 className="font-headline-md font-bold text-on-background flex items-center gap-3">
            <Activity className="text-tertiary" /> Live Monitor: Contest #{id}
          </h1>
        </div>
        <div className="flex gap-4">
          <button
            onClick={handleDownloadCsv}
            className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-lg font-bold hover:bg-primary/20 transition-colors"
          >
            <Download size={16} /> Download CSV
          </button>
          <div className="bg-surface-variant px-4 py-2 rounded-lg flex flex-col items-center">
            <span className="font-label-caps text-on-surface-variant">Participants</span>
            <span className="font-headline-sm font-bold text-on-surface flex items-center gap-2"><Users size={16} /> {leaderboard.length}</span>
          </div>
        </div>
      </header>

      <div className="px-6 pt-4 border-b border-outline-variant flex gap-6 shrink-0">
        {contest?.type !== 'ASSIGNMENT' && (
          <button 
            onClick={() => setActiveTab('stream')}
            className={`pb-3 font-label-caps flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'stream' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
          >
            <ActivitySquare size={16} /> Event Stream
          </button>
        )}
        <button 
          onClick={() => setActiveTab('leaderboard')}
          className={`pb-3 font-label-caps flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'leaderboard' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
        >
          <Trophy size={16} /> Leaderboard
        </button>
        <button 
          onClick={() => setActiveTab('submissions')}
          className={`pb-3 font-label-caps flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'submissions' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
        >
          <List size={16} /> Submissions
        </button>
        <button 
          onClick={() => setActiveTab('participants')}
          className={`pb-3 font-label-caps flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'participants' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
        >
          <Users size={16} /> Participants & Proctoring
        </button>
      </div>

      <div className="flex-1 p-6 overflow-hidden flex flex-col">
        {activeTab === 'stream' && (
          <div className="flex-1 bg-[#0b1c30] rounded-xl border border-outline-variant/30 overflow-y-auto p-4 font-code-sm">
            {logs.map((log) => (
              <div key={log.id} className="mb-2 pb-2 border-b border-outline-variant/10 flex items-start gap-4 hover:bg-white/5 p-2 rounded transition-colors">
                <span className="text-outline shrink-0">[{log.time}]</span>
                <span className={`shrink-0 font-bold ${log.type === 'PROCTOR' ? 'text-error' : 'text-[green]'}`}>
                  {log.type === 'PROCTOR' ? <AlertTriangle size={14} className="inline mr-1" /> : null}
                  {log.type}
                </span>
                <span className="text-secondary-fixed-dim shrink-0">{log.user}</span>
                <span className="text-on-primary-container">{log.message}</span>
              </div>
            ))}
            {logs.length === 0 && <div className="text-outline animate-pulse mt-4">Waiting for new events...</div>}
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="flex-1 overflow-auto bg-surface border border-outline-variant rounded-xl">
            <table className="w-full text-left whitespace-nowrap">
              <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant w-16 text-center">Rank</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Participant</th>
                  {problems.map((p: any) => (
                    <th key={p.problemId} className="px-6 py-3 font-label-caps text-on-surface-variant text-center max-w-[150px] truncate" title={p.problem?.title}>
                      {p.label || p.problem?.title}
                    </th>
                  ))}
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant text-right">Marks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {leaderboard.map((user, idx) => (
                  <tr key={user.userId} className="hover:bg-surface-container-lowest transition-colors">
                    <td className="px-6 py-4 font-bold text-center text-on-surface-variant">#{idx + 1}</td>
                    <td className="px-6 py-4">
                      <div className="font-body-md font-semibold text-on-surface">{user.name}</div>
                      <div className="text-xs text-on-surface-variant">{user.email}</div>
                    </td>
                    {problems.map((p: any) => (
                      <td key={p.problemId} className="px-6 py-4 text-center font-code-sm text-on-surface-variant">
                        {user.problemScores?.[p.problemId] || 0}
                      </td>
                    ))}
                    <td className="px-6 py-4 text-right font-code-sm font-bold text-primary">
                      {user.score}
                    </td>
                  </tr>
                ))}
                {leaderboard.length === 0 && (
                  <tr><td colSpan={3 + problems.length} className="px-6 py-12 text-center text-on-surface-variant">No participants have solved problems yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'submissions' && (
          <div className="flex-1 overflow-auto bg-surface border border-outline-variant rounded-xl">
            <table className="w-full text-left whitespace-nowrap">
              <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Time</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Participant</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Problem</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Verdict</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant text-right">Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {submissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-surface-container-lowest transition-colors">
                    <td className="px-6 py-4 font-code-sm text-on-surface-variant">{new Date(sub.createdAt).toLocaleTimeString()}</td>
                    <td className="px-6 py-4 text-on-surface font-body-sm">{sub.user?.email}</td>
                    <td className="px-6 py-4 text-on-surface font-body-sm">{sub.problem?.title}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2 py-1 rounded font-label-caps text-[10px] ${
                        sub.verdict === 'AC' ? 'bg-[green]/10 text-[green]' :
                        sub.verdict === 'PENDING' || sub.verdict === 'JUDGING' ? 'bg-surface-variant text-on-surface-variant' :
                        'bg-error-container text-on-error-container'
                      }`}>
                        {sub.verdict}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => fetchCode(sub.id)}
                        className="text-primary hover:text-primary/80 font-label-caps text-xs flex items-center justify-end gap-1 w-full"
                      >
                        <Code size={14} /> View
                      </button>
                    </td>
                  </tr>
                ))}
                {submissions.length === 0 && (
                  <tr><td colSpan={5} className="px-6 py-12 text-center text-on-surface-variant">No submissions yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'participants' && (
          <div className="flex-1 overflow-auto bg-surface border border-outline-variant rounded-xl">
            <table className="w-full text-left whitespace-nowrap">
              <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Participant</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant text-center">Violations</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant text-center">Status</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {participants.map((p) => (
                  <tr key={p.userId} className="hover:bg-surface-container-lowest transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-body-md font-semibold text-on-surface">{p.user?.name || 'Unknown'}</div>
                      <div className="text-xs text-on-surface-variant">{p.user?.email || 'Unknown'}</div>
                    </td>
                    <td className="px-6 py-4 text-center font-code-sm font-bold text-error">
                      {p.proctorViolations}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {p.isTerminated ? (
                        <span className="px-2 py-1 text-xs font-bold rounded bg-error/20 text-error">
                          Terminated
                        </span>
                      ) : p.isSubmitted ? (
                        <span className="px-2 py-1 text-xs font-bold rounded bg-blue-500/20 text-blue-400">
                          Submitted
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs font-bold rounded bg-green-500/20 text-green-400">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right flex justify-end gap-2">
                      {p.isTerminated && (
                        <button
                          onClick={() => handleRevokeTermination(p.userId)}
                          className="px-3 py-1 text-sm bg-tertiary text-on-tertiary rounded hover:opacity-90 transition-opacity"
                        >
                          Revoke Penalty
                        </button>
                      )}
                      {p.isSubmitted && (
                        <button
                          onClick={() => handleRevokeSubmission(p.userId)}
                          className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                        >
                          Unlock Test
                        </button>
                      )}
                      <button
                        onClick={() => handleExtraTime(p.userId)}
                        className="px-3 py-1 text-sm bg-[#374151] text-white hover:bg-[#4b5563] rounded transition-colors"
                      >
                        + Time
                      </button>
                    </td>
                  </tr>
                ))}
                {participants.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-12 text-center text-on-surface-variant">No participants registered.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {viewingCode && (
        <div className="absolute inset-0 z-50 bg-background/80 backdrop-blur flex items-center justify-center p-6">
          <div className="bg-surface border border-outline-variant rounded-xl shadow-lg w-full max-w-4xl max-h-full flex flex-col">
            <div className="p-4 border-b border-outline-variant flex justify-between items-center bg-surface-container-low rounded-t-xl">
              <h3 className="font-headline-sm font-bold flex items-center gap-2"><Code className="text-primary" size={20} /> Submission Code</h3>
              <button onClick={() => setViewingCode(null)} className="p-1 hover:bg-surface-variant rounded transition-colors text-on-surface-variant">
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-[#0b1c30]">
              <pre className="text-[13px] leading-relaxed text-on-primary-container font-code-sm">
                <code>{viewingCode}</code>
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

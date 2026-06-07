import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { api } from '../../api/axios';
import { 
  ArrowLeft, Clock, ShieldAlert, Play, Send, 
  Code2, Terminal, CheckCircle2, XCircle, CircleDot,
  Loader2, List, AlertCircle, RotateCcw, Minimize2, Maximize2, Menu, Sun, Moon, X, Sparkles, Cpu
} from 'lucide-react';
import Editor from '@monaco-editor/react';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import { pollSubmissionUntilDone } from '../../hooks/useSubmission';
import { SubmissionVerdictModal } from '../../components/SubmissionVerdictModal';
import { Loader } from '../../components/ui/Loader';
import { useTheme } from '../../contexts/ThemeContext';

const LANGUAGE_TEMPLATES: Record<string, { id: number; template: string }> = {
  'cpp': {
    id: 54, // C++ (GCC 9.2.0)
    template: `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    int n;\n    if (cin >> n) {\n        cout << n * 2 << endl;\n    }\n    return 0;\n}`
  },
  'python': {
    id: 71, // Python (3.8.1)
    template: `# Write your code here\nimport sys\n\ndef main():\n    line = sys.stdin.readline().strip()\n    if line:\n        val = int(line)\n        print(val * 2)\n\nif __name__ == '__main__':\n    main()`
  },
  'java': {
    id: 62, // Java (OpenJDK 13)
    template: `import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your code here\n        Scanner sc = new Scanner(System.in);\n        if (sc.hasNextInt()) {\n            int n = sc.nextInt();\n            System.out.println(n * 2);\n        }\n    }\n}`
  },
  'javascript': {
    id: 63,
    template: `const fs = require('fs');\nconst input = fs.readFileSync(0, 'utf-8').trim().split('\\n');\n\nfunction main() {\n    // Write your code here\n    if (input.length > 0 && input[0] !== '') {\n        console.log(parseInt(input[0]) * 2);\n    }\n}\n\nmain();`
  }
};

function isCasePassed(result: any) {
  return result?.passed === true || result?.status?.id === 3;
}

function getRunVerdictSummary(results: any[]) {
  if (results.every(isCasePassed)) return { label: 'Accepted', className: 'text-green-500' };
  if (results.some((r) => r.status?.id === 6)) return { label: 'Compile Error', className: 'text-red-500' };
  if (results.some((r) => r.status?.id === 5)) return { label: 'Time Limit Exceeded', className: 'text-red-500' };
  if (results.some((r) => r.status?.id >= 7 && r.status?.id <= 12)) return { label: 'Runtime Error', className: 'text-red-500' };
  return { label: 'Wrong Answer', className: 'text-red-500' };
}

export function ContestArena() {
  const { theme, toggleTheme } = useTheme();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const initialIndex = parseInt(searchParams.get('problemIndex') || '0', 10);
  const [contest, setContest] = useState<any>(null);
  const [solvedProblemIds, setSolvedProblemIds] = useState<string[]>([]);
  const [problemScores, setProblemScores] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  
  const [selectedProblemIndex, setSelectedProblemIndex] = useState(initialIndex);
  const [problemLangs, setProblemLangs] = useState<Record<string, string>>({});
  const [problemCodes, setProblemCodes] = useState<Record<string, string>>({});
  
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmittingContest, setIsSubmittingContest] = useState(false);
  const [isConfirmFinishOpen, setIsConfirmFinishOpen] = useState(false);
  const [verdict, setVerdict] = useState<any>(null);
  const [recentSubmissions, setRecentSubmissions] = useState<any[]>([]);
  const [viewingSubmission, setViewingSubmission] = useState<any>(null);
  const [viewingCode, setViewingCode] = useState<string>('');
  const [activeLeftTab, setActiveLeftTab] = useState<'description' | 'submissions' | 'submission_detail'>('description');

  const handleViewSubmission = async (subId: string) => {
    try {
      const res = await api.get(`/submissions/${subId}`);
      setViewingSubmission(res.data);
      setViewingCode(res.data.code);
    } catch (err) {
      alert('Failed to load submission code');
    }
  };

  const [isCompiling, setIsCompiling] = useState(false);
  const [runResults, setRunResults] = useState<any[] | null>(null);
  const [isRunPanelOpen, setIsRunPanelOpen] = useState(true);

  const [activeRunTab, setActiveRunTab] = useState<'testcase' | 'result'>('testcase');
  const [activeTestCaseIndex, setActiveTestCaseIndex] = useState(0);
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [timeLeft, setTimeLeft] = useState<string>('');

  // Proctoring States
  const [isTerminated, setIsTerminated] = useState(false);
  const [terminationMessage, setTerminationMessage] = useState('');
  const [showViolationWarning, setShowViolationWarning] = useState(false);
  const [violationType, setViolationType] = useState('');
  const [violationCount, setViolationCount] = useState(0);
  const [isFullScreenWarningOpen, setIsFullScreenWarningOpen] = useState(false);

  const isGloballyEnded = contest?.endTime ? new Date(contest.endTime).getTime() <= new Date().getTime() : false;

  useEffect(() => {
    if (!contest || !contest.endTime) return;
    const endTime = new Date(contest.endTime).getTime();
    const penaltyMs = (contest.registration?.timePenaltySeconds || 0) * 1000;
    
    const updateTime = () => {
      const now = new Date().getTime();
      
      if (endTime <= now) {
        setTimeLeft('PRACTICE MODE');
        return;
      }

      const diff = endTime - now - penaltyMs;
      if (diff <= 0) {
        setTimeLeft('ENDED');
        return;
      }
      
      const months = Math.floor(diff / (1000 * 60 * 60 * 24 * 30));
      if (months > 0) {
        setTimeLeft(`${months} month${months > 1 ? 's' : ''} left`);
        return;
      }

      const weeks = Math.floor(diff / (1000 * 60 * 60 * 24 * 7));
      if (weeks > 0) {
        setTimeLeft(`${weeks} week${weeks > 1 ? 's' : ''} left`);
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      if (days > 0) {
        setTimeLeft(`${days} day${days > 1 ? 's' : ''} left`);
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      
      const hStr = hours > 0 ? `${hours.toString().padStart(2, '0')}:` : '';
      const mStr = minutes.toString().padStart(2, '0');
      const sStr = seconds.toString().padStart(2, '0');
      
      setTimeLeft(`${hStr}${mStr}:${sStr}`);
    };
    
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [contest]);

  useEffect(() => {
    if (!contest || !contest.isProctored || isTerminated || contest.registration?.isTerminated || isGloballyEnded) return;

    if (!document.fullscreenElement) {
      setIsFullScreenWarningOpen(true);
    }

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullScreenWarningOpen(true);
        logViolation('FULLSCREEN_EXIT');
      } else {
        setIsFullScreenWarningOpen(false);
      }
    };

    let blurTimeout: ReturnType<typeof setTimeout> | null = null;
    let isBlurred = false;
    
    const handleBlur = () => {
      if (!isBlurred && !blurTimeout) {
        blurTimeout = setTimeout(() => {
          isBlurred = true;
          logViolation('TAB_BLUR');
        }, 1000);
      }
    };

    const handleFocus = () => {
      if (blurTimeout) {
        clearTimeout(blurTimeout);
        blurTimeout = null;
      }
      isBlurred = false;
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleBlur();
      } else {
        handleFocus();
      }
    };

    let wasFocused = document.hasFocus();
    const focusCheckInterval = setInterval(() => {
      const isFocused = document.hasFocus();
      if (!isFocused && wasFocused) {
        handleBlur();
      } else if (isFocused && !wasFocused) {
        handleFocus();
      }
      wasFocused = isFocused;
    }, 500);

    let lastRafTime = performance.now();
    let rafId: number;
    const checkRAF = (time: number) => {
      const delta = time - lastRafTime;
      lastRafTime = time;
      
      // If frame is delayed by > 500ms, the OS likely suspended the window (Mission Control/Background)
      if (delta > 500) {
        handleBlur();
      }
      rafId = requestAnimationFrame(checkRAF);
    };
    rafId = requestAnimationFrame(checkRAF);

    const handleResize = () => {
      if (document.fullscreenElement && window.innerHeight < window.screen.height) {
        handleBlur(); // macOS menu bar dropped down (Mission Control activated)
      }
    };

    const heartbeatInterval = setInterval(() => {
      api.post(`/contests/${id}/heartbeat`).catch(console.error);
    }, 10000);

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('mouseleave', handleBlur);
    document.addEventListener('mouseenter', handleFocus);
    window.addEventListener('resize', handleResize);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('mouseleave', handleBlur);
      document.removeEventListener('mouseenter', handleFocus);
      window.removeEventListener('resize', handleResize);
      clearInterval(heartbeatInterval);
      clearInterval(focusCheckInterval);
      cancelAnimationFrame(rafId);
      if (blurTimeout) clearTimeout(blurTimeout);
    };
  }, [contest, isTerminated, isGloballyEnded]);

  const logViolation = async (type: string) => {
    try {
      const { data } = await api.post(`/contests/${id}/proctor`, { type });
      setViolationType(type);
      setViolationCount(data.registration?.proctorViolations || 1);
      setShowViolationWarning(true);
      setTimeout(() => setShowViolationWarning(false), 5000);
      
      if (data.registration?.isTerminated) {
        setIsTerminated(true);
        setTerminationMessage('Your contest session has been terminated because you have switched tabs or exited fullscreen too many times.');
      } else {
        fetchContest();
      }
    } catch (err: any) {
      if (err.response?.status === 403 && err.response.data?.error?.message.includes('terminated')) {
        setIsTerminated(true);
        setTerminationMessage(err.response.data.error.message);
      }
      console.error('Failed to log violation', err);
    }
  };


  useEffect(() => {
    fetchContest();
  }, [id]);

  useEffect(() => {
    if (contest && contest.contestProblems.length > 0) {
      fetchSubmissions(contest.contestProblems[selectedProblemIndex].problem.id);
    }
  }, [selectedProblemIndex, contest]);

  useEffect(() => {
    setRunResults(null);
    setVerdict(null);
    setActiveLeftTab('description');
  }, [selectedProblemIndex]);

  const fetchContest = async () => {
    if (!contest) setLoading(true);
    try {
      const { data } = await api.get(`/contests/${id}?arena=true`);
      setContest(data);
      if (data.registration?.isTerminated) {
        setIsTerminated(true);
        setTerminationMessage('Your contest session has been terminated because you have switched tabs or exited fullscreen too many times.');
      } else {
        setIsTerminated(false);
      }
      setSolvedProblemIds(data.solvedProblemIds || []);
      setProblemScores(data.problemScores || {});
    } catch (err: any) {
      console.error(err);
      if (err.response?.status === 403 && err.response.data?.error?.message.includes('terminated')) {
        setIsTerminated(true);
        setTerminationMessage(err.response.data.error.message);
      } else {
        alert(err.response?.data?.error?.message || 'Failed to load contest');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissions = async (problemId: string) => {
    try {
      const { data } = await api.get(`/submissions?contestId=${id}&problemId=${problemId}`);
      setRecentSubmissions(data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const getCurrentLang = (problemId: string) => {
    const selected = problemLangs[problemId];
    if (selected && (!contest?.allowedLanguages || contest.allowedLanguages.includes(selected))) {
      return selected;
    }
    return contest?.allowedLanguages?.[0] || 'cpp';
  };

  const handleResetCode = () => {
    if (window.confirm('Are you sure you want to reset your code? This will erase your current work.')) {
      const currentProblem = contest.contestProblems[selectedProblemIndex].problem;
      const lang = getCurrentLang(currentProblem.id);
      setProblemCodes(prev => ({ ...prev, [`${currentProblem.id}_${lang}`]: LANGUAGE_TEMPLATES[lang].template }));
    }
  };

  const handleRun = async () => {
    if (!contest) return;
    const currentProblem = contest.contestProblems[selectedProblemIndex].problem;
    
    setIsCompiling(true);
    setRunResults(null);
    setIsRunPanelOpen(true);

    const lang = getCurrentLang(currentProblem.id);
    const payload = {
      problemId: currentProblem.id,
      language: lang.toUpperCase(),
      judge0LangId: LANGUAGE_TEMPLATES[lang].id,
      code: problemCodes[`${currentProblem.id}_${lang}`] !== undefined ? problemCodes[`${currentProblem.id}_${lang}`] : LANGUAGE_TEMPLATES[lang].template
    };

    try {
      const { data } = await api.post('/submissions/run', payload);
      setRunResults(data.results);
      setActiveRunTab('result');
      setActiveTestCaseIndex(0);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to run code');
      setIsRunPanelOpen(false);
    } finally {
      setIsCompiling(false);
    }
  };

  const handleSubmit = async () => {
    if (!contest) return;
    const currentProblem = contest.contestProblems[selectedProblemIndex].problem;
    
    setIsRunning(true);
    setVerdict(null);
    setActiveLeftTab('submission_detail');

    const lang = getCurrentLang(currentProblem.id);
    const payload = {
      problemId: currentProblem.id,
      contestId: id,
      language: lang.toUpperCase(),
      judge0LangId: LANGUAGE_TEMPLATES[lang].id,
      code: problemCodes[`${currentProblem.id}_${lang}`] !== undefined ? problemCodes[`${currentProblem.id}_${lang}`] : LANGUAGE_TEMPLATES[lang].template
    };

    try {
      const { data } = await api.post('/submissions', payload);
      const result = await pollSubmissionUntilDone(data.id);
      setVerdict(result);
      setActiveLeftTab('submission_detail');
      if (result.verdict === 'AC' || (result.passedCount && result.totalCount)) {
        fetchContest();
      }
      fetchSubmissions(currentProblem.id);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to submit code');
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmitContest = async () => {
    setIsSubmittingContest(true);
    setIsConfirmFinishOpen(false);
    try {
      await api.post(`/contests/${id}/submit`);
      window.location.href = '/app/contests';
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to submit contest');
      setIsSubmittingContest(false);
    }
  };

  if (loading) return (
    <div className="flex-1 flex flex-col items-center justify-center bg-background text-on-surface">
      <Loader fullScreen={false} message="Loading Contest Arena..." />
    </div>
  );

  if ((isTerminated || contest?.registration?.isTerminated) && !isGloballyEnded) return (
    <div className="flex-1 flex flex-col items-center justify-center bg-background text-on-surface p-8">
      <ShieldAlert size={80} className="text-red-500 mb-6" />
      <h1 className="text-3xl font-bold text-red-500 mb-4">Session Terminated</h1>
      <p className="text-xl text-on-surface-variant text-center max-w-lg leading-relaxed">
        {terminationMessage || 'Your contest session has been terminated due to proctoring violations.'}
      </p>
      <div className="flex gap-4 mt-8">
        <button onClick={() => fetchContest()} className="px-6 py-3 bg-surface hover:bg-surface-variant text-on-surface font-bold rounded-lg transition-colors border border-outline-variant">
          Refresh Status
        </button>
        <div className="flex items-center gap-4">
          <div className="text-right flex items-center gap-4">
            <button 
              onClick={() => {
                fetchContest();
                if (currentProblem) fetchSubmissions(currentProblem.id);
              }}
              className="px-4 py-2 text-primary hover:bg-primary/10 rounded-lg font-bold transition-colors flex items-center gap-2"
            >
              <RotateCcw size={16} />
              Refresh Status
            </button>
            <Link to="/app/contests" className="px-6 py-3 bg-primary hover:bg-primary/90 text-on-primary font-bold rounded-lg transition-colors">
              Return to Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  if (timeLeft === 'ENDED' && !isGloballyEnded) return (
    <div className="flex-1 flex flex-col items-center justify-center bg-background text-on-surface p-8">
      <Clock size={80} className="text-outline mb-6" />
      <h1 className="text-3xl font-bold text-on-surface mb-4">Time's Up!</h1>
      <p className="text-xl text-on-surface-variant text-center max-w-lg leading-relaxed">
        The contest has ended or your personal time limit has expired due to penalties.
      </p>
      <div className="flex gap-4 mt-8">
        <button onClick={() => fetchContest()} className="px-6 py-3 bg-surface hover:bg-surface-variant text-on-surface font-bold rounded-lg transition-colors border border-outline-variant">
          Refresh Status
        </button>
        <Link to="/app/contests" className="px-6 py-3 bg-primary hover:bg-primary/90 text-on-primary font-bold rounded-lg transition-colors">
          Return to Dashboard
        </Link>
      </div>
    </div>
  );

  if (!contest) return <div className="p-8 text-white">Contest Not Found</div>;

  const currentProblem = contest.contestProblems[selectedProblemIndex]?.problem;

  if (!currentProblem) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-background text-on-surface p-8 h-full">
        <AlertCircle size={80} className="text-outline mb-6" />
        <h1 className="text-3xl font-bold text-on-surface mb-4">No Problems Available</h1>
        <p className="text-xl text-on-surface-variant text-center max-w-lg leading-relaxed">
          This contest does not have any problems yet or the selected problem is invalid.
        </p>
        <Link to="/app/contests" className="mt-8 px-6 py-3 bg-primary hover:bg-primary/90 text-on-primary font-bold rounded-lg transition-colors">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const maxScore = contest?.contestProblems?.reduce((a: number, p: any) => a + Number(p.points || 0), 0) || 0;
  const rawScore = Number(Object.values(problemScores || {}).reduce((a: number, b: any) => a + Number(b), 0));
  const totalScore = Math.max(0, rawScore - (contest?.registration?.scorePenalty || 0));

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-background relative">
      {isGloballyEnded && (
        <div className="w-full bg-blue-500/10 border-b border-blue-500/20 px-4 py-2 flex items-center justify-center gap-2">
          <AlertCircle size={16} className="text-blue-500" />
          <span className="text-sm font-semibold text-blue-500">
            Contest has ended. Practice mode is active. Submissions will not affect your score.
          </span>
        </div>
      )}
      {/* Proctoring Overlays */}
      {isFullScreenWarningOpen && contest.isProctored && (
        <div className="absolute inset-0 z-50 bg-background/90 flex flex-col items-center justify-center p-8 backdrop-blur-sm">
          <ShieldAlert size={64} className="text-red-500 mb-6 animate-pulse" />
          <h2 className="text-3xl font-bold text-on-surface mb-4">Fullscreen Required</h2>
          <p className="text-xl text-on-surface-variant mb-8 text-center max-w-lg">
            This is a proctored contest. You must remain in fullscreen mode. Exiting fullscreen will result in a time and score penalty.
          </p>
          <button
            onClick={() => {
              if (document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen().catch(console.error);
              }
            }}
            className="px-8 py-4 bg-primary hover:bg-primary/90 text-on-primary font-bold rounded-xl text-lg transition-all"
          >
            Enter Fullscreen
          </button>
        </div>
      )}
      
      {showViolationWarning && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-red-600 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-4 animate-in fade-in slide-in-from-top-4">
          <AlertCircle size={24} />
          <div>
            <h4 className="font-bold">Proctoring Violation Logged</h4>
            <p className="text-sm">
              {violationType === 'TAB_BLUR' ? 'Tab switching detected.' : 'Exited fullscreen.'} 
              <br/>A 10 min time penalty and 15 mark penalty has been applied.
              <br/><span className="font-bold text-yellow-300">Attempt {violationCount} / 3</span>
            </p>
          </div>
        </div>
      )}

      {/* Confirm Finish Modal */}
      {isConfirmFinishOpen && (
        <div className="absolute inset-0 z-[60] bg-background/80 flex items-center justify-center p-8 backdrop-blur-sm">
          <div className="bg-surface-variant border border-outline-variant p-8 rounded-2xl max-w-md w-full shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-red-800" />
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-red-500/10 rounded-full">
                <AlertCircle size={32} className="text-red-500" />
              </div>
              <h2 className="text-2xl font-bold text-on-surface font-display">Finish Contest?</h2>
            </div>
            <p className="text-on-surface-variant mb-8 leading-relaxed">
              Are you sure you want to finish and submit the contest? You will not be able to return to it later.
            </p>
            <div className="flex justify-end gap-4">
              <button
                onClick={() => setIsConfirmFinishOpen(false)}
                className="px-6 py-2.5 bg-surface hover:bg-surface-container text-on-surface font-semibold rounded-lg transition-colors border border-outline-variant"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitContest}
                className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-colors shadow-lg flex items-center gap-2"
              >
                <CheckCircle2 size={18} /> Yes, Submit Now
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="shrink-0 p-4 border-b border-outline-variant bg-surface flex justify-between items-center text-on-surface">
        <div className="flex items-center gap-4">
          {contest.type === 'ASSIGNMENT' && (
            <Link to={`/app/contests/${contest.id}/overview`} className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant rounded-full transition-all" title="Back to Overview">
              <ArrowLeft size={20} />
            </Link>
          )}
          <h1 className="font-headline-sm font-bold text-on-surface">{contest.title}</h1>
        </div>
        <div className="flex items-center gap-6">
          <button 
            onClick={toggleTheme} 
            className="p-2 text-outline hover:text-on-surface transition-colors bg-surface-variant/50 hover:bg-surface-variant rounded-full"
            title="Toggle Theme"
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <div className="flex items-center gap-2 text-primary font-bold text-sm bg-primary/10 px-3 py-1.5 rounded-lg border border-primary/20" title="Your Total Marks">
            Score: {totalScore} / {maxScore}
          </div>
          <div className={`flex items-center gap-2 font-code-md font-bold min-w-[100px] ${isGloballyEnded ? 'text-blue-500' : 'text-error'}`}>
            <Clock size={18} /> {timeLeft || (contest.type === 'ASSIGNMENT' ? 'Assignment Active' : 'Active')}
          </div>
          {contest.type !== 'ASSIGNMENT' && contest.isProctored && !isGloballyEnded && (
            <div className="flex items-center gap-2 text-tertiary text-sm px-3 py-1 bg-tertiary/10 border border-tertiary/20 rounded-full">
              <ShieldAlert size={14} /> Proctoring Active
            </div>
          )}
          {contest.type !== 'ASSIGNMENT' && contest.isProctored && !isGloballyEnded && (
            <div className="flex items-center gap-2 text-red-500 font-bold text-sm bg-red-500/10 px-3 py-1.5 rounded-lg border border-red-500/20" title="Proctor Violations">
              Penalties: {contest.registration?.proctorViolations || 0}
            </div>
          )}
          <div className="flex items-center gap-3">
            <select 
              value={getCurrentLang(currentProblem.id)}
              onChange={(e) => {
                const newLang = e.target.value;
                setProblemLangs(prev => ({ ...prev, [currentProblem.id]: newLang }));
                if (problemCodes[`${currentProblem.id}_${newLang}`] === undefined) {
                  setProblemCodes(prev => ({ ...prev, [`${currentProblem.id}_${newLang}`]: LANGUAGE_TEMPLATES[newLang].template }));
                }
              }}
              disabled={isRunning}
              className="bg-surface-variant text-on-surface border border-outline-variant rounded-xl px-4 py-2 text-sm font-semibold outline-none focus:border-primary-container disabled:opacity-50"
            >
              {(!contest.allowedLanguages || contest.allowedLanguages.includes('cpp')) && <option value="cpp">C++ 17 (GCC)</option>}
              {(!contest.allowedLanguages || contest.allowedLanguages.includes('python')) && <option value="python">Python (3.8.1)</option>}
              {(!contest.allowedLanguages || contest.allowedLanguages.includes('java')) && <option value="java">Java (OpenJDK 17)</option>}
              {(!contest.allowedLanguages || contest.allowedLanguages.includes('javascript')) && <option value="javascript">JavaScript (Node.js)</option>}
            </select>
            <button
              onClick={handleRun}
              disabled={isRunning || isCompiling}
              className="px-4 py-2 bg-surface-container-high border border-outline-variant text-on-surface rounded-xl font-label-caps flex items-center gap-2 hover:bg-surface-variant transition-colors disabled:opacity-50"
            >
              {isCompiling ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />} Run
            </button>
            <button
              onClick={handleSubmit}
              disabled={isRunning || isCompiling}
              className="px-4 py-2 bg-primary text-white rounded-xl font-label-caps flex items-center gap-2 hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
            >
              {isRunning ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Submit
            </button>
            {contest.type !== 'ASSIGNMENT' && !isGloballyEnded && (
              <button
                onClick={() => setIsConfirmFinishOpen(true)}
                disabled={isSubmittingContest}
                className="px-4 py-2 ml-4 bg-red-600 text-white rounded-xl font-label-caps flex items-center gap-2 hover:bg-red-700 transition-colors shadow-sm disabled:opacity-50"
                title="Finish Contest"
              >
                {isSubmittingContest ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />} Finish Contest
              </button>
            )}
          </div>
        </div>
      </header>

      <PanelGroup orientation="horizontal" className="flex-1 overflow-hidden relative min-h-0">
        {/* Left pane: Problem Selector & Description */}
        {!isFullScreen && (
        <Panel defaultSize={45} minSize={20} className="flex flex-row bg-background min-h-0 text-on-surface">
          
          {/* Problem Tabs Sidebar */}
          {isSidebarOpen && (
          <div className="flex flex-col overflow-y-auto border-r border-outline-variant bg-surface shrink-0 w-64">
            {contest.contestProblems.map((cp: any, index: number) => {
              const maxPoints = cp.points || 0;
              const currentScore = problemScores[cp.problem.id] || 0;
              const isCompleted = (currentScore >= maxPoints && maxPoints > 0) || solvedProblemIds.includes(cp.problem.id);
              const isPartiallySolved = currentScore > 0 && !isCompleted;

              return (
                <button
                  key={cp.problem.id}
                  onClick={() => setSelectedProblemIndex(index)}
                  className={`px-4 py-4 font-bold text-sm text-left transition-colors flex flex-col gap-2 border-l-4 ${
                    selectedProblemIndex === index 
                      ? 'border-primary text-primary bg-primary/10' 
                      : 'border-transparent text-outline hover:text-on-surface hover:bg-surface-variant/50'
                  }`}
                >
                  <div className="leading-snug break-words">
                    {cp.label} - {cp.problem.title}
                  </div>
                  {isCompleted && (
                    <span className="flex items-center gap-1 text-[10px] text-green-500 uppercase tracking-wider font-bold">
                      <CheckCircle2 size={12} /> Completed
                    </span>
                  )}
                  {isPartiallySolved && (
                    <span className="flex items-center gap-1 text-[10px] text-yellow-500 uppercase tracking-wider font-bold">
                      <CircleDot size={12} /> Partial
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          )}

          <div className="p-6 overflow-y-auto scrollbar-thin flex-1">
            {currentProblem ? (
              <div className="max-w-none flex flex-col gap-6">
                {/* Tabs for Description & Submissions */}
                <div className="flex border-b border-outline-variant pb-0 gap-6">
                  <button
                    onClick={() => setActiveLeftTab('description')}
                    className={`pb-3 font-bold text-sm transition-colors border-b-2 ${
                      activeLeftTab === 'description' 
                        ? 'border-primary text-primary' 
                        : 'border-transparent text-outline hover:text-on-surface'
                    }`}
                  >
                    Description
                  </button>
                  {contest.type === 'ASSIGNMENT' && (
                    <button
                      onClick={() => setActiveLeftTab('submissions')}
                      className={`pb-3 font-bold text-sm transition-colors border-b-2 ${
                        activeLeftTab === 'submissions' 
                          ? 'border-primary text-primary' 
                          : 'border-transparent text-outline hover:text-on-surface'
                      }`}
                    >
                      Submissions
                    </button>
                  )}
                  {(verdict || isRunning) && (
                    <button 
                      onClick={() => setActiveLeftTab('submission_detail')}
                      className={`pb-3 font-bold text-sm transition-colors border-b-2 flex items-center gap-2 ${activeLeftTab === 'submission_detail' ? 'border-primary text-primary' : 'border-transparent text-outline hover:text-on-surface'}`}
                    >
                      <div className="flex items-center gap-1.5 font-bold">
                        {isRunning ? (
                          <span className="text-primary flex items-center gap-2">
                            <Loader2 size={14} className="animate-spin" /> Evaluating
                          </span>
                        ) : (
                          <>
                            <span className={verdict?.verdict === 'AC' ? 'text-green-500' : 'text-red-500'}>
                              {verdict?.verdict === 'AC' ? 'Accepted' : verdict?.verdict}
                            </span>
                            <div 
                              className="ml-1 hover:bg-surface-variant rounded p-0.5" 
                              onClick={(e) => {
                                e.stopPropagation();
                                setVerdict(null);
                                setActiveLeftTab('description');
                              }}
                            >
                              <XCircle size={14} />
                            </div>
                          </>
                        )}
                      </div>
                    </button>
                  )}
                </div>

                {activeLeftTab === 'description' ? (
                  <>
                    <div className="flex flex-wrap gap-2 items-center">
                  <button 
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="p-1 hover:bg-surface-variant rounded mr-1 text-outline hover:text-on-surface transition-colors"
                    title={isSidebarOpen ? "Hide question panel" : "Show question panel"}
                  >
                    <Menu size={18} />
                  </button>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full font-bold text-xs tracking-wider border ${
                    currentProblem.difficulty === 'EASY' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                    currentProblem.difficulty === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
                    'bg-red-500/10 text-red-500 border-red-500/20'
                  }`}>
                    {currentProblem.difficulty}
                  </span>
                  <span className="text-xs text-outline font-mono">Time Limit: {currentProblem.cpuTimeLimit || 2}s</span>
                  <span className="text-xs text-outline font-mono">Memory Limit: {currentProblem.memoryLimit || 256000} KB</span>
                  <span className="text-xs text-primary font-mono ml-auto">{contest.contestProblems[selectedProblemIndex].points} Points</span>
                </div>

                <div className="border-b border-outline-variant pb-4">
                  <h2 className="text-2xl font-extrabold tracking-tight mb-4">{currentProblem.title}</h2>
                  <div className="whitespace-pre-wrap text-on-surface-variant leading-relaxed text-sm mb-6">
                    {currentProblem.statementMd || currentProblem.description}
                  </div>

                  {currentProblem.inputFormat && (
                    <div className="mb-6">
                      <h3 className="text-lg font-bold text-on-surface mb-2">Input Format</h3>
                      <div className="text-on-surface-variant leading-relaxed text-sm whitespace-pre-wrap">
                        {currentProblem.inputFormat}
                      </div>
                    </div>
                  )}

                  {currentProblem.outputFormat && (
                    <div className="mb-6">
                      <h3 className="text-lg font-bold text-on-surface mb-2">Output Format</h3>
                      <div className="text-on-surface-variant leading-relaxed text-sm whitespace-pre-wrap">
                        {currentProblem.outputFormat}
                      </div>
                    </div>
                  )}

                  {currentProblem.constraints && (
                    <div className="mb-6">
                      <h3 className="text-sm font-bold text-outline mb-2">Constraints</h3>
                      <div className="bg-surface-variant text-on-surface-variant p-4 rounded-xl border border-outline-variant font-mono text-sm whitespace-pre-wrap">
                        {currentProblem.constraints}
                      </div>
                    </div>
                  )}



                  {currentProblem.explanation && (
                    <div className="mb-6">
                      <h3 className="text-sm font-bold text-outline mb-2">Explanation</h3>
                      <div className="bg-surface-variant text-on-surface-variant p-4 rounded-xl border border-outline-variant text-sm whitespace-pre-wrap leading-relaxed">
                        {currentProblem.explanation}
                      </div>
                    </div>
                  )}
                </div>
                  </>
                ) : activeLeftTab === 'submissions' ? (
                  <div className="space-y-4">
                    <h3 className="font-bold text-lg mb-4">Submissions for {currentProblem.title}</h3>
                    {recentSubmissions.length > 0 ? (
                      <div className="space-y-2">
                        {recentSubmissions.map((sub: any) => (
                          <div key={sub.id} className="flex justify-between items-center p-3 bg-surface rounded-xl border border-outline-variant text-xs">
                            <div className="flex items-center gap-3">
                              <span className={`font-bold px-2 py-0.5 rounded ${
                                sub.verdict === 'AC' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                              }`}>
                                {sub.verdict}
                              </span>
                              <span className="text-outline font-mono">{sub.language}</span>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-outline flex items-center gap-2">
                                {sub.runtimeMs && <span>{sub.runtimeMs}ms</span>}
                                <span>{new Date(sub.createdAt).toLocaleTimeString()}</span>
                              </div>
                              {contest.type === 'ASSIGNMENT' && (
                                <button
                                  onClick={() => handleViewSubmission(sub.id)}
                                  className="text-primary hover:underline font-semibold text-xs"
                                >
                                  View Code
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-outline text-sm">No submissions yet for this problem.</div>
                    )}
                  </div>
                ) : activeLeftTab === 'submission_detail' ? (
                  <div className="flex flex-col h-full text-center items-center justify-center py-12">
                    {isRunning ? (
                      <>
                        <Loader2 className="animate-spin text-primary mb-4" size={48} />
                        <h3 className="text-2xl font-extrabold mb-2 text-on-surface">Evaluating Solution</h3>
                        <p className="text-sm text-on-surface-variant">Compiling and running on Judge0 cluster...</p>
                      </>
                    ) : verdict ? (
                      <>
                        {verdict.verdict === 'AC' ? (
                          <>
                            <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mb-4">
                              <CheckCircle2 size={36} className="text-green-400" />
                            </div>
                            <h3 className="text-2xl font-extrabold text-green-400 mb-1 flex items-center gap-1.5 justify-center">
                              Accepted <Sparkles className="text-yellow-500" size={18} />
                            </h3>
                            <p className="text-sm text-on-surface-variant mb-8">
                              Passed all {verdict.totalCount ?? ''} testcases.
                            </p>
                          </>
                        ) : (
                          <>
                            <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mb-4">
                              <XCircle size={36} className="text-red-400" />
                            </div>
                            <h3 className="text-2xl font-extrabold text-red-400 mb-1">
                              {verdict.verdict}
                            </h3>
                            <p className="text-sm text-on-surface-variant mb-8">
                              {verdict.passedCount != null && verdict.totalCount != null
                                ? `Passed ${verdict.passedCount} of ${verdict.totalCount} testcases.`
                                : 'Your solution did not pass all testcases.'}
                            </p>
                          </>
                        )}
                        <div className="grid grid-cols-2 gap-6 w-full max-w-sm p-5 bg-surface rounded-2xl border border-outline-variant shadow-lg mb-6 text-sm font-mono mx-auto">
                          <div className="text-left">
                            <span className="text-on-surface-variant text-xs block mb-1">RUNTIME</span>
                            <span className="text-lg font-bold flex items-center gap-1.5 text-on-surface">
                              <Cpu size={16} className="text-primary" /> {verdict.runtimeMs ?? '—'} <span className="text-sm font-normal text-on-surface-variant">ms</span>
                            </span>
                          </div>
                          <div className="text-left">
                            <span className="text-on-surface-variant text-xs block mb-1">MEMORY</span>
                            <span className="text-lg font-bold flex items-center gap-1.5 text-on-surface">
                              <Terminal size={16} className="text-tertiary" /> {verdict.memoryKb ?? '—'} <span className="text-sm font-normal text-on-surface-variant">KB</span>
                            </span>
                          </div>
                        </div>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="text-outline">Select a problem to start coding.</div>
            )}
          </div>
        </Panel>
        )}

        {!isFullScreen && (
        <PanelResizeHandle className="w-2 bg-outline-variant hover:bg-primary-container transition-colors cursor-col-resize flex items-center justify-center relative z-20">
          <div className="w-0.5 h-8 bg-outline rounded" />
        </PanelResizeHandle>
        )}

        {/* Right pane: Monaco Editor */}
        <Panel defaultSize={isFullScreen ? 100 : 55} minSize={20} className="flex flex-col bg-background relative text-on-surface min-h-0 overflow-hidden">
          
          <div className="flex items-center justify-between p-3 bg-surface border-b border-outline-variant text-xs font-semibold text-outline">
            <div className="flex items-center gap-2">
              <span className="text-primary-container">Source Editor</span>
              <span>•</span>
              <span>UTF-8</span>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={handleResetCode}
                className="hover:text-on-surface transition-colors flex items-center gap-1"
                title="Reset to default code"
              >
                <RotateCcw size={14} />
              </button>
              <button 
                onClick={() => setIsFullScreen(!isFullScreen)}
                className="hover:text-on-surface transition-colors flex items-center gap-1"
                title="Toggle Full Screen"
              >
                {isFullScreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
            </div>
          </div>

          <div className="flex-1 w-full bg-background relative flex flex-col min-h-0 overflow-hidden">
            <PanelGroup orientation="vertical">
              <Panel defaultSize={isRunPanelOpen ? 60 : 100} minSize={10} className="flex flex-col min-h-0 relative">
                <div ref={editorContainerRef} className="flex-1 min-h-0 relative" onPaste={(e) => {
                  if (contest.allowPaste === false) {
                    e.preventDefault();
                    alert('Pasting code is disabled for this contest.');
                  }
                }}>
              <Editor
                height="100%"
                language={getCurrentLang(currentProblem.id)}
                theme={theme === 'light' ? 'light' : 'vs-dark'}
                value={problemCodes[`${currentProblem.id}_${getCurrentLang(currentProblem.id)}`] !== undefined ? problemCodes[`${currentProblem.id}_${getCurrentLang(currentProblem.id)}`] : LANGUAGE_TEMPLATES[getCurrentLang(currentProblem.id)].template}
                onChange={(value) => setProblemCodes(prev => ({ ...prev, [`${currentProblem.id}_${getCurrentLang(currentProblem.id)}`]: value || '' }))}
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  scrollBeyondLastLine: false,
                  smoothScrolling: true,
                  padding: { top: 24, bottom: 24 },
                  wordWrap: 'on'
                }}
              />
            </div>
          </Panel>
            
            {/* Run Panel */}
            {isRunPanelOpen && (
              <>
                <PanelResizeHandle className="h-2 bg-surface border-t border-outline-variant hover:bg-primary-container transition-colors cursor-row-resize flex items-center justify-center relative z-20">
                  <div className="h-0.5 w-8 bg-outline rounded" />
                </PanelResizeHandle>
                <Panel defaultSize={40} minSize={10} className="flex flex-col relative z-10 font-sans shadow-[0_-8px_30px_rgba(0,0,0,0.5)] bg-surface-container">
                  
                  {/* Header Tabs */}
                <div className="flex items-center gap-1 px-4 pt-2 border-b border-outline-variant bg-surface-container text-sm">
                  <button 
                    onClick={() => setActiveRunTab('testcase')}
                    className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors ${activeRunTab === 'testcase' ? 'border-primary-container text-on-surface font-medium' : 'border-transparent text-outline hover:text-on-surface'}`}
                  >
                    <CheckCircle2 size={16} /> Testcase
                  </button>
                  <button 
                    onClick={() => setActiveRunTab('result')}
                    className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors ${activeRunTab === 'result' ? 'border-primary-container text-on-surface font-medium' : 'border-transparent text-outline hover:text-on-surface'}`}
                  >
                    <Terminal size={16} /> Test Result
                  </button>
                  <div className="flex-1" />
                  <button onClick={() => setIsRunPanelOpen(false)} className="text-outline hover:text-on-surface pb-2">
                    <XCircle size={18} />
                  </button>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-4 scrollbar-thin bg-surface-container">
                  {isCompiling ? (
                    <div className="h-full flex flex-col items-center justify-center text-outline">
                      <Loader2 className="animate-spin mb-2" size={24} />
                      <span className="text-sm">Judging on testcases...</span>
                    </div>
                  ) : activeRunTab === 'testcase' ? (
                    <div className="flex flex-col h-full text-sm">
                      {/* Case Selector Pills */}
                      <div className="flex gap-2 mb-4 overflow-x-auto pb-1 shrink-0">
                        {currentProblem?.testcases?.map((tc: any, idx: number) => (
                          <button
                            key={idx}
                            onClick={() => setActiveTestCaseIndex(idx)}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors ${
                              activeTestCaseIndex === idx ? 'bg-surface-container-highest text-on-surface' : 'bg-surface-container text-outline hover:bg-surface-container-high'
                            }`}
                          >
                            Case {idx + 1}
                          </button>
                        ))}
                      </div>
                      
                      {/* Active Case Details */}
                      {currentProblem?.testcases && currentProblem.testcases[activeTestCaseIndex] ? (
                        <div className="space-y-4">
                          <div>
                            <span className="text-xs text-outline mb-1 block">Input</span>
                            <pre className="bg-surface-container-high p-3 rounded-lg text-on-surface-variant text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                              {currentProblem.testcases[activeTestCaseIndex].input}
                            </pre>
                          </div>
                          <div>
                            <span className="text-xs text-outline mb-1 block">Expected Output</span>
                            <pre className="bg-surface-container-high p-3 rounded-lg text-on-surface-variant text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                              {currentProblem.testcases[activeTestCaseIndex].expectedOutput}
                            </pre>
                          </div>
                        </div>
                      ) : (
                        <div className="text-outline">No sample testcases available.</div>
                      )}
                    </div>
                  ) : activeRunTab === 'result' && runResults ? (
                    <div className="flex flex-col h-full">
                      {(() => {
                        const summary = getRunVerdictSummary(runResults);
                        const activeResult = runResults[activeTestCaseIndex];
                        const activePassed = isCasePassed(activeResult);
                        return (
                          <>
                      <div className="flex items-center gap-4 mb-4">
                        <h2 className={`text-2xl font-semibold ${summary.className}`}>
                          {summary.label}
                        </h2>
                        <span className="text-outline text-sm mt-1">
                          {runResults.filter(isCasePassed).length}/{runResults.length} testcases passed
                        </span>
                        <span className="text-outline text-sm mt-1">
                          Runtime: {runResults.length > 0 ? (Math.max(...runResults.map((r: any) => parseFloat(r.time || '0'))) * 1000).toFixed(0) : 0} ms
                        </span>
                      </div>

                      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
                        {runResults.map((res: any, idx: number) => (
                          <button
                            key={idx}
                            onClick={() => setActiveTestCaseIndex(idx)}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors ${
                              activeTestCaseIndex === idx ? 'bg-surface-container-highest text-on-surface' : 'bg-surface-container text-outline hover:bg-surface-container-high'
                            }`}
                          >
                            {isCasePassed(res) ? (
                              <CheckCircle2 size={14} className="text-green-500" />
                            ) : (
                              <XCircle size={14} className="text-red-500" />
                            )}
                            Case {idx + 1}
                          </button>
                        ))}
                      </div>

                      {activeResult && (
                        <div className="space-y-4">
                          {!activePassed && activeResult.status?.description && (
                            <div className="flex items-center gap-2 text-red-400 text-sm font-medium">
                              <AlertCircle size={16} />
                              {activeResult.status.description}
                            </div>
                          )}

                          {activeResult.compile_output && (
                            <div>
                              <span className="text-xs text-outline mb-1 block">Compiler Output</span>
                              <pre className="bg-surface-container-high p-3 rounded-lg text-red-400 text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                                {activeResult.compile_output}
                              </pre>
                            </div>
                          )}

                          <div>
                            <span className="text-xs text-outline mb-1 block">Input</span>
                            <pre className="bg-surface-container-high p-3 rounded-lg text-on-surface-variant text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                              {activeResult.input}
                            </pre>
                          </div>
                          <div>
                            <span className="text-xs text-outline mb-1 block">Output</span>
                            <pre className={`bg-surface-container-high p-3 rounded-lg text-sm font-mono overflow-x-auto whitespace-pre-wrap ${
                              activePassed ? 'text-green-500' : 'text-red-500'
                            }`}>
                              {activeResult.stdout?.trim() || '(no output)'}
                            </pre>
                          </div>
                          {!activeResult.isCustom && (
                            <div>
                              <span className="text-xs text-outline mb-1 block">Expected</span>
                              <pre className="bg-surface-container-high p-3 rounded-lg text-green-500 text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                                {activeResult.expectedOutput}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                          </>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center text-outline text-sm">
                      Run your code to see results here.
                    </div>
                  )}
                </div>
                </Panel>
              </>
            )}
            </PanelGroup>
          </div>
        </Panel>
      </PanelGroup>

      {viewingSubmission && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-outline-variant rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-outline-variant flex justify-between items-center bg-surface-container-lowest">
              <h3 className="font-bold text-lg text-on-surface">Submission Code</h3>
              <button 
                onClick={() => setViewingSubmission(null)}
                className="p-2 text-outline hover:text-on-surface transition-colors rounded-lg hover:bg-surface-variant"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-4 flex-1 overflow-auto bg-surface-container-low">
              <pre className="text-sm font-mono text-gray-300">
                <code>{viewingCode}</code>
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

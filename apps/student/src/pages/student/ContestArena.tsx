import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/axios';
import { 
  ArrowLeft, Clock, ShieldAlert, Play, Send, 
  Code2, Terminal, CheckCircle2, XCircle, 
  Loader2, List, AlertCircle, RotateCcw, Minimize2, Maximize2
} from 'lucide-react';
import Editor from '@monaco-editor/react';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import { pollSubmissionUntilDone } from '../../hooks/useSubmission';
import { SubmissionVerdictModal } from '../../components/SubmissionVerdictModal';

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
  const { id } = useParams();
  const [contest, setContest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const [selectedProblemIndex, setSelectedProblemIndex] = useState(0);
  const [selectedLang, setSelectedLang] = useState('cpp');
  const [code, setCode] = useState('');
  
  const [isRunning, setIsRunning] = useState(false);
  const [verdict, setVerdict] = useState<any>(null);
  const [recentSubmissions, setRecentSubmissions] = useState<any[]>([]);

  const [isCompiling, setIsCompiling] = useState(false);
  const [runResults, setRunResults] = useState<any[] | null>(null);
  const [isRunPanelOpen, setIsRunPanelOpen] = useState(true);

  const [activeRunTab, setActiveRunTab] = useState<'testcase' | 'result'>('testcase');
  const [activeTestCaseIndex, setActiveTestCaseIndex] = useState(0);
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const [isFullScreen, setIsFullScreen] = useState(false);
  const [timeLeft, setTimeLeft] = useState<string>('');

  useEffect(() => {
    if (!contest || !contest.endTime) return;
    const endTime = new Date(contest.endTime).getTime();
    
    const updateTime = () => {
      const now = new Date().getTime();
      const diff = endTime - now;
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
    fetchContest();
  }, [id]);

  useEffect(() => {
    if (contest && contest.contestProblems.length > 0) {
      setCode(LANGUAGE_TEMPLATES[selectedLang].template);
      fetchSubmissions(contest.contestProblems[selectedProblemIndex].problem.id);
    }
  }, [selectedLang, selectedProblemIndex, contest]);

  const fetchContest = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/contests/${id}`);
      setContest(data);
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.error?.message || 'Failed to load contest');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissions = async (problemId: string) => {
    try {
      const { data } = await api.get(`/submissions?contestId=${id}&problemId=${problemId}`);
      setRecentSubmissions(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetCode = () => {
    if (window.confirm('Are you sure you want to reset your code? This will erase your current work.')) {
      setCode(LANGUAGE_TEMPLATES[selectedLang]?.template || '');
    }
  };

  const handleRun = async () => {
    if (!contest) return;
    const currentProblem = contest.contestProblems[selectedProblemIndex].problem;
    
    setIsCompiling(true);
    setRunResults(null);
    setIsRunPanelOpen(true);

    const payload = {
      problemId: currentProblem.id,
      language: selectedLang.toUpperCase(),
      judge0LangId: LANGUAGE_TEMPLATES[selectedLang].id,
      code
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

    const payload = {
      problemId: currentProblem.id,
      contestId: id,
      language: selectedLang.toUpperCase(),
      judge0LangId: LANGUAGE_TEMPLATES[selectedLang].id,
      code
    };

    try {
      const { data } = await api.post('/submissions', payload);
      const result = await pollSubmissionUntilDone(data.id);
      setVerdict(result);
      fetchSubmissions(currentProblem.id);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to submit code');
    } finally {
      setIsRunning(false);
    }
  };

  if (loading) return (
    <div className="flex-1 flex flex-col items-center justify-center bg-[#0a0f1d] text-white">
      <Loader2 className="animate-spin text-primary-container mb-4" size={40} />
      <p className="font-semibold text-gray-400">Loading Contest Arena...</p>
    </div>
  );

  if (!contest) return <div className="p-8 text-white">Contest Not Found</div>;

  const currentProblem = contest.contestProblems[selectedProblemIndex]?.problem;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-background">
      <header className="shrink-0 p-4 border-b border-outline-variant bg-[#111827] flex justify-between items-center text-white">
        <div className="flex items-center gap-4">
          <Link to="/app/contests" className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-full transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="font-headline-sm font-bold text-white">{contest.title}</h1>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-error font-code-md font-bold min-w-[100px]">
            <Clock size={18} /> {timeLeft || (contest.type === 'ASSIGNMENT' ? 'Assignment Active' : 'Active')}
          </div>
          {contest.type !== 'ASSIGNMENT' && (
            <div className="flex items-center gap-2 text-tertiary text-sm px-3 py-1 bg-tertiary/10 border border-tertiary/20 rounded-full">
              <ShieldAlert size={14} /> Proctoring Active
            </div>
          )}
          <div className="flex items-center gap-3">
            <select 
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              disabled={isRunning}
              className="bg-[#1e293b] text-white border border-[#334155] rounded-xl px-4 py-2 text-sm font-semibold outline-none focus:border-primary-container disabled:opacity-50"
            >
              <option value="cpp">C++ (GCC 9.2.0)</option>
              <option value="python">Python (3.8.1)</option>
              <option value="java">Java (OpenJDK 13)</option>
            </select>
            <button 
              onClick={handleRun}
              disabled={isRunning || isCompiling}
              className="px-4 py-2 bg-[#1e293b] border border-[#334155] rounded-xl font-label-caps flex items-center gap-2 hover:bg-[#2d3748] transition-colors disabled:opacity-50"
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
          </div>
        </div>
      </header>

      <PanelGroup orientation="horizontal" className="flex-1 overflow-hidden relative min-h-0">
        {/* Left pane: Problem Selector & Description */}
        {!isFullScreen && (
        <Panel defaultSize={45} minSize={20} className="flex flex-col bg-[#0b0f19] min-h-0 text-white">
          
          {/* Problem Tabs */}
          <div className="flex overflow-x-auto border-b border-[#2d3748] bg-[#111827] shrink-0">
            {contest.contestProblems.map((cp: any, index: number) => (
              <button
                key={cp.problem.id}
                onClick={() => setSelectedProblemIndex(index)}
                className={`px-6 py-3 font-bold text-sm border-b-2 whitespace-nowrap transition-colors ${
                  selectedProblemIndex === index 
                    ? 'border-primary text-primary bg-primary/5' 
                    : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5'
                }`}
              >
                {cp.label} - {cp.problem.title}
              </button>
            ))}
          </div>

          <div className="p-6 overflow-y-auto scrollbar-thin flex-1">
            {currentProblem ? (
              <div className="max-w-none flex flex-col gap-6">
                <div className="flex flex-wrap gap-2 items-center">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full font-bold text-xs tracking-wider border ${
                    currentProblem.difficulty === 'EASY' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                    currentProblem.difficulty === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
                    'bg-red-500/10 text-red-400 border-red-500/20'
                  }`}>
                    {currentProblem.difficulty}
                  </span>
                  <span className="text-xs text-gray-500 font-mono">Time Limit: {currentProblem.cpuTimeLimit || 2}s</span>
                  <span className="text-xs text-gray-500 font-mono">Memory Limit: {currentProblem.memoryLimit || 256000} KB</span>
                  <span className="text-xs text-primary font-mono ml-auto">{contest.contestProblems[selectedProblemIndex].points} Points</span>
                </div>

                <div className="border-b border-[#2d3748] pb-4">
                  <h2 className="text-2xl font-extrabold tracking-tight mb-4">{currentProblem.title}</h2>
                  <div className="whitespace-pre-wrap text-gray-300 leading-relaxed text-sm mb-6">
                    {currentProblem.statementMd || currentProblem.description}
                  </div>

                  {currentProblem.inputFormat && (
                    <div className="mb-6">
                      <h3 className="text-lg font-bold text-white mb-2">Input Format</h3>
                      <div className="text-gray-300 leading-relaxed text-sm whitespace-pre-wrap">
                        {currentProblem.inputFormat}
                      </div>
                    </div>
                  )}

                  {currentProblem.outputFormat && (
                    <div className="mb-6">
                      <h3 className="text-lg font-bold text-white mb-2">Output Format</h3>
                      <div className="text-gray-300 leading-relaxed text-sm whitespace-pre-wrap">
                        {currentProblem.outputFormat}
                      </div>
                    </div>
                  )}

                  {currentProblem.constraints && (
                    <div className="mb-6">
                      <h3 className="text-sm font-bold text-gray-400 mb-2">Constraints</h3>
                      <div className="bg-[#1e293b] text-gray-300 p-4 rounded-xl border border-[#334155] font-mono text-sm whitespace-pre-wrap">
                        {currentProblem.constraints}
                      </div>
                    </div>
                  )}



                  {currentProblem.explanation && (
                    <div className="mb-6">
                      <h3 className="text-sm font-bold text-gray-400 mb-2">Explanation</h3>
                      <div className="bg-[#1e293b] text-gray-300 p-4 rounded-xl border border-[#334155] text-sm whitespace-pre-wrap leading-relaxed">
                        {currentProblem.explanation}
                      </div>
                    </div>
                  )}
                </div>

                {/* Submissions History */}
                {recentSubmissions.length > 0 && (
                  <div className="mt-8 border-t border-[#2d3748] pt-6 space-y-4">
                    <h3 className="font-bold text-lg">Submissions for {currentProblem.title}</h3>
                    <div className="space-y-2">
                      {recentSubmissions.map((sub: any) => (
                        <div key={sub.id} className="flex justify-between items-center p-3 bg-[#111827] rounded-xl border border-[#2d3748] text-xs">
                          <div className="flex items-center gap-3">
                            <span className={`font-bold px-2 py-0.5 rounded ${
                              sub.verdict === 'AC' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                            }`}>
                              {sub.verdict}
                            </span>
                            <span className="text-gray-400 font-mono">{sub.language}</span>
                          </div>
                          <div className="text-gray-500 flex items-center gap-2">
                            {sub.runtimeMs && <span>{sub.runtimeMs}ms</span>}
                            <span>{new Date(sub.createdAt).toLocaleTimeString()}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-gray-500">Select a problem to start coding.</div>
            )}
          </div>
        </Panel>
        )}

        {!isFullScreen && (
        <PanelResizeHandle className="w-2 bg-[#2d3748] hover:bg-primary-container transition-colors cursor-col-resize flex items-center justify-center relative z-20">
          <div className="w-0.5 h-8 bg-gray-500 rounded" />
        </PanelResizeHandle>
        )}

        {/* Right pane: Monaco Editor */}
        <Panel defaultSize={isFullScreen ? 100 : 55} minSize={20} className="flex flex-col bg-[#0f1424] relative text-white min-h-0 overflow-hidden">
          
          {verdict && (
            <SubmissionVerdictModal
              verdict={verdict}
              onClose={() => setVerdict(null)}
              closeLabel="Continue Coding"
            />
          )}

          {isRunning && (
            <div className="absolute inset-0 bg-[#070b16]/70 z-20 flex flex-col items-center justify-center p-8 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-4 bg-[#111827] border border-[#2d3748] px-8 py-6 rounded-2xl shadow-xl">
                <Loader2 className="animate-spin text-primary-container" size={36} />
                <div>
                  <h4 className="font-bold text-center">Evaluating Solution</h4>
                  <p className="text-xs text-gray-400 mt-1">Compiling and running on Judge0 cluster...</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between p-3 bg-[#111827] border-b border-[#2d3748] text-xs font-semibold text-gray-400">
            <div className="flex items-center gap-2">
              <span className="text-primary-container">Source Editor</span>
              <span>•</span>
              <span>UTF-8</span>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={handleResetCode}
                className="hover:text-white transition-colors flex items-center gap-1"
                title="Reset to default code"
              >
                <RotateCcw size={14} />
              </button>
              <button 
                onClick={() => setIsFullScreen(!isFullScreen)}
                className="hover:text-white transition-colors flex items-center gap-1"
                title="Toggle Full Screen"
              >
                {isFullScreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
            </div>
          </div>

          <div className="flex-1 w-full bg-[#0d111d] relative flex flex-col min-h-0 overflow-hidden">
            <PanelGroup orientation="vertical">
              <Panel defaultSize={isRunPanelOpen ? 60 : 100} minSize={10} className="flex flex-col min-h-0 relative">
                <div ref={editorContainerRef} className="flex-1 min-h-0 relative">
              <Editor
                height="100%"
                theme="vs-dark"
                language={selectedLang === 'cpp' ? 'cpp' : selectedLang}
                value={code}
                onChange={(val) => setCode(val || '')}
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
                <PanelResizeHandle className="h-2 bg-[#1e1e1e] border-t border-[#333] hover:bg-primary-container transition-colors cursor-row-resize flex items-center justify-center relative z-20">
                  <div className="h-0.5 w-8 bg-gray-500 rounded" />
                </PanelResizeHandle>
                <Panel defaultSize={40} minSize={10} className="flex flex-col relative z-10 font-sans shadow-[0_-8px_30px_rgba(0,0,0,0.5)] bg-[#1e1e1e]">
                  
                  {/* Header Tabs */}
                <div className="flex items-center gap-1 px-4 pt-2 border-b border-[#333] bg-[#1e1e1e] text-sm">
                  <button 
                    onClick={() => setActiveRunTab('testcase')}
                    className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors ${activeRunTab === 'testcase' ? 'border-primary-container text-white font-medium' : 'border-transparent text-gray-400 hover:text-gray-200'}`}
                  >
                    <CheckCircle2 size={16} /> Testcase
                  </button>
                  <button 
                    onClick={() => setActiveRunTab('result')}
                    className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors ${activeRunTab === 'result' ? 'border-primary-container text-white font-medium' : 'border-transparent text-gray-400 hover:text-gray-200'}`}
                  >
                    <Terminal size={16} /> Test Result
                  </button>
                  <div className="flex-1" />
                  <button onClick={() => setIsRunPanelOpen(false)} className="text-gray-400 hover:text-white pb-2">
                    <XCircle size={18} />
                  </button>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-4 scrollbar-thin bg-[#1e1e1e]">
                  {isCompiling ? (
                    <div className="h-full flex flex-col items-center justify-center text-gray-400">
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
                              activeTestCaseIndex === idx ? 'bg-[#333] text-white' : 'bg-[#1e1e1e] text-gray-400 hover:bg-[#2a2a2a]'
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
                            <span className="text-xs text-gray-500 mb-1 block">Input</span>
                            <pre className="bg-[#2a2a2a] p-3 rounded-lg text-gray-200 text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                              {currentProblem.testcases[activeTestCaseIndex].input}
                            </pre>
                          </div>
                          <div>
                            <span className="text-xs text-gray-500 mb-1 block">Expected Output</span>
                            <pre className="bg-[#2a2a2a] p-3 rounded-lg text-gray-400 text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                              {currentProblem.testcases[activeTestCaseIndex].expectedOutput}
                            </pre>
                          </div>
                        </div>
                      ) : (
                        <div className="text-gray-500">No sample testcases available.</div>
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
                        <span className="text-gray-400 text-sm mt-1">
                          {runResults.filter(isCasePassed).length}/{runResults.length} testcases passed
                        </span>
                        <span className="text-gray-400 text-sm mt-1">
                          Runtime: {runResults.length > 0 ? (Math.max(...runResults.map((r: any) => parseFloat(r.time || '0'))) * 1000).toFixed(0) : 0} ms
                        </span>
                      </div>

                      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
                        {runResults.map((res: any, idx: number) => (
                          <button
                            key={idx}
                            onClick={() => setActiveTestCaseIndex(idx)}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors ${
                              activeTestCaseIndex === idx ? 'bg-[#333] text-white' : 'bg-[#1e1e1e] text-gray-400 hover:bg-[#2a2a2a]'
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
                              <span className="text-xs text-gray-500 mb-1 block">Compiler Output</span>
                              <pre className="bg-[#2a2a2a] p-3 rounded-lg text-red-400 text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                                {activeResult.compile_output}
                              </pre>
                            </div>
                          )}

                          <div>
                            <span className="text-xs text-gray-500 mb-1 block">Input</span>
                            <pre className="bg-[#2a2a2a] p-3 rounded-lg text-gray-200 text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                              {activeResult.input}
                            </pre>
                          </div>
                          <div>
                            <span className="text-xs text-gray-500 mb-1 block">Output</span>
                            <pre className={`bg-[#2a2a2a] p-3 rounded-lg text-sm font-mono overflow-x-auto whitespace-pre-wrap ${
                              activePassed ? 'text-green-400' : 'text-red-400'
                            }`}>
                              {activeResult.stdout?.trim() || '(no output)'}
                            </pre>
                          </div>
                          {!activeResult.isCustom && (
                            <div>
                              <span className="text-xs text-gray-500 mb-1 block">Expected</span>
                              <pre className="bg-[#2a2a2a] p-3 rounded-lg text-green-400 text-sm font-mono overflow-x-auto whitespace-pre-wrap">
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
                    <div className="h-full flex items-center justify-center text-gray-500 text-sm">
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
    </div>
  );
}

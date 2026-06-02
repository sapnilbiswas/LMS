import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/axios';
import { 
  ArrowLeft, 
  Play, 
  Send, 
  Code2, 
  Terminal, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Loader2,
  FileText,
  Clock,
  ChevronDown,
  ChevronUp,
  Cpu,
  Sparkles,
  Minimize2,
  List,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  RotateCcw,
  Maximize2
} from 'lucide-react';
import Editor from '@monaco-editor/react';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import { pollSubmissionUntilDone, getVerdictLabel } from '../../hooks/useSubmission';
import { Loader } from '../../components/ui/Loader';

const LANGUAGE_TEMPLATES: Record<string, { id: number; template: string }> = {
  'cpp': {
    id: 54,
    template: `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    int n;\n    if (cin >> n) {\n        cout << n * 2 << endl;\n    }\n    return 0;\n}`
  },
  'python': {
    id: 71,
    template: `# Write your code here\nimport sys\n\ndef main():\n    line = sys.stdin.readline().strip()\n    if line:\n        val = int(line)\n        print(val * 2)\n\nif __name__ == '__main__':\n    main()`
  },
  'java': {
    id: 62,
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

export function PracticeSolve() {
  const { id } = useParams();
  const [problem, setProblem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedLang, setSelectedLang] = useState('cpp');
  const [code, setCode] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [verdict, setVerdict] = useState<any>(null);
  const [recentSubmissions, setRecentSubmissions] = useState<any[]>([]);

  const [isCompiling, setIsCompiling] = useState(false);
  const [runResults, setRunResults] = useState<any[] | null>(null);
  const [isRunPanelOpen, setIsRunPanelOpen] = useState(true);
  
  const [activeRunTab, setActiveRunTab] = useState<'testcases' | 'result'>('testcases');
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [activeTestCaseIndex, setActiveTestCaseIndex] = useState(0);
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const [isProblemListOpen, setIsProblemListOpen] = useState(false);
  const [allProblems, setAllProblems] = useState<any[]>([]);
  const [problemSearch, setProblemSearch] = useState('');

  useEffect(() => {
    if (isProblemListOpen && allProblems.length === 0) {
      api.get('/problems?limit=1000').then((res) => {
        setAllProblems(res.data?.data || []);
      });
    }
  }, [isProblemListOpen]);


  const [activeLeftTab, setActiveLeftTab] = useState<'description' | 'submissions' | 'submission_detail'>('description');
  const [expandedSubmission, setExpandedSubmission] = useState<string | null>(null);
  const [submissionCode, setSubmissionCode] = useState<Record<string, string>>({});
  const [loadingSubmissionCode, setLoadingSubmissionCode] = useState<string | null>(null);

  const handleToggleSubmission = async (submissionId: string) => {
    if (expandedSubmission === submissionId) {
      setExpandedSubmission(null);
      return;
    }
    setExpandedSubmission(submissionId);
    if (!submissionCode[submissionId]) {
      setLoadingSubmissionCode(submissionId);
      try {
        const { data } = await api.get(`/submissions/${submissionId}`);
        setSubmissionCode(prev => ({ ...prev, [submissionId]: data.code || 'Code not available' }));
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingSubmissionCode(null);
      }
    }
  };



  useEffect(() => {
    fetchProblem();
    fetchSubmissions();
  }, [id]);

  useEffect(() => {
    if (problem) {
      setCode(LANGUAGE_TEMPLATES[selectedLang].template);
    }
  }, [selectedLang, problem]);

  const fetchProblem = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/problems/${id}`);
      setProblem(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissions = async () => {
    try {
      const { data } = await api.get(`/submissions?problemId=${id}`);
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
    if (!problem) return;
    
    setIsCompiling(true);
    setRunResults(null);
    setIsRunPanelOpen(true);

    const payload = {
      problemId: problem.id,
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
    if (!problem) return;
    setIsRunning(true);
    setVerdict(null);

    const payload = {
      problemId: problem.id,
      language: selectedLang.toUpperCase(),
      judge0LangId: LANGUAGE_TEMPLATES[selectedLang].id,
      code
    };

    try {
      const { data } = await api.post('/submissions', payload);
      const result = await pollSubmissionUntilDone(data.id);
      setVerdict(result);
      setActiveLeftTab('submission_detail');
      fetchSubmissions();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to submit code');
    } finally {
      setIsRunning(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-background text-white">
        <Loader fullScreen={false} message="Loading Problem Workspace..." />
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#0a0f1d] text-white p-8">
        <XCircle className="text-red-500 mb-4" size={48} />
        <h2 className="text-2xl font-bold mb-2">Problem Not Found</h2>
        <Link to="/app/practice" className="text-primary-container hover:underline font-bold flex items-center gap-1">
          <ArrowLeft size={16} /> Back to Practice Archive
        </Link>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#0a0f1d] text-white relative">
      {/* Workspace Header */}
      <header className="shrink-0 p-4 border-b border-[#2d3748] bg-[#111827] flex flex-col sm:flex-row gap-4 justify-between items-center z-10 relative">
        <div className="flex items-center gap-4">
          <Link to="/app/practice" className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-full transition-all">
            <ArrowLeft size={20} />
          </Link>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsProblemListOpen(!isProblemListOpen)}
              className="flex items-center gap-2 text-sm font-semibold text-gray-300 hover:text-white hover:bg-gray-800 px-3 py-1.5 rounded-lg transition-colors"
            >
              <List size={18} /> Problem List
            </button>
            
            <div className="flex items-center gap-1 text-gray-400">
              <button 
                className="p-1 hover:text-white hover:bg-gray-800 rounded transition-colors"
                title="Previous Problem"
                onClick={() => {
                  const currIdx = allProblems.findIndex(p => p.id === problem?.id);
                  if (currIdx > 0) {
                    window.location.href = `/app/practice/${allProblems[currIdx - 1].id}`;
                  }
                }}
              >
                <ChevronLeft size={20} />
              </button>
              <button 
                className="p-1 hover:text-white hover:bg-gray-800 rounded transition-colors"
                title="Next Problem"
                onClick={() => {
                  const currIdx = allProblems.findIndex(p => p.id === problem?.id);
                  if (currIdx >= 0 && currIdx < allProblems.length - 1) {
                    window.location.href = `/app/practice/${allProblems[currIdx + 1].id}`;
                  }
                }}
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          <div className="h-6 w-[1px] bg-gray-700 mx-2 hidden sm:block" />

          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Code2 className="text-primary-container" /> {problem.displayId ? `${problem.displayId}. ` : ''}{problem.title}
            </h1>
          </div>
        </div>
        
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
            className="px-5 py-2 bg-[#1e293b] border border-[#334155] rounded-xl font-bold flex items-center gap-2 hover:bg-[#2d3748] transition-all disabled:opacity-50"
          >
            {isCompiling ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />} Run Code
          </button>
          
          <button 
            onClick={handleSubmit}
            disabled={isRunning || isCompiling}
            className="px-5 py-2 bg-primary hover:bg-primary-container text-white rounded-xl font-bold flex items-center gap-2 transition-all shadow-md shadow-primary/20 disabled:opacity-50"
          >
            {isRunning ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Submit
          </button>
        </div>
      </header>

      {/* Problem List Dropdown */}
      {isProblemListOpen && (
        <div className="absolute top-[65px] left-16 w-[450px] max-w-[90vw] bg-[#222222] z-50 rounded-xl shadow-2xl flex flex-col h-[70vh] border border-[#444] overflow-hidden">
          <div className="flex justify-between items-center p-3 border-b border-[#444] bg-[#222222]">
            <h2 className="font-bold text-base text-white flex items-center gap-2">
              Problem List
            </h2>
            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold text-gray-400">
                {allProblems.filter(p => p.status === 'SOLVED').length}/{allProblems.length} Solved
              </span>
              <button onClick={() => setIsProblemListOpen(false)} className="text-gray-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
          </div>
          <div className="p-3 border-b border-[#333] bg-[#222]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input 
                type="text" 
                placeholder="Search questions" 
                value={problemSearch}
                onChange={(e) => setProblemSearch(e.target.value)}
                className="w-full bg-[#111] text-white border border-[#333] rounded-md pl-9 pr-4 py-1.5 text-sm focus:border-primary-container outline-none placeholder:text-gray-500"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#111111]">
            {allProblems
              .filter(p => p.title.toLowerCase().includes(problemSearch.toLowerCase()) || p.displayId?.toString().includes(problemSearch))
              .map(p => (
              <Link 
                key={p.id} 
                to={`/app/practice/${p.id}`} 
                onClick={() => setIsProblemListOpen(false)}
                className={`flex justify-between items-center px-4 py-3 border-b border-[#333] hover:bg-[#2a2a2a] transition-colors group ${p.id === problem?.id ? 'bg-[#333] border-l-4 border-l-primary-container' : 'border-l-4 border-l-transparent'}`}
              >
                <span className="text-sm font-semibold text-gray-200 group-hover:text-white transition-colors">
                  {p.displayId ? `${p.displayId}. ` : ''}{p.title}
                </span>
                <span className={`text-[12px] font-bold ${
                  p.difficulty === 'EASY' ? 'text-[#00b8a3]' :
                  p.difficulty === 'MEDIUM' ? 'text-[#ffc01e]' :
                  'text-[#ff375f]'
                }`}>
                  {p.difficulty === 'MEDIUM' ? 'Med.' : p.difficulty === 'EASY' ? 'Easy' : 'Hard'}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Main split view */}
      <PanelGroup orientation="horizontal" className="flex-1 overflow-hidden relative min-h-0">
        
        {/* Left Side - Description / Submissions */}
        {!isFullScreen && (
          <Panel defaultSize={50} minSize={20} className="flex flex-col bg-[#0b0f19] min-h-0">
          <div className="flex bg-[#111827] border-b border-[#2d3748] px-2 pt-2 shrink-0">
            <button 
              onClick={() => setActiveLeftTab('description')}
              className={`px-4 py-2 text-sm font-medium border-b-2 flex items-center gap-2 ${activeLeftTab === 'description' ? 'border-primary-container text-white' : 'border-transparent text-gray-400 hover:text-gray-200'}`}
            >
              <FileText size={16} /> Description
            </button>
            {verdict && (
              <button 
                onClick={() => setActiveLeftTab('submission_detail')}
                className={`px-4 py-2 text-sm font-medium border-b-2 flex items-center gap-2 ${activeLeftTab === 'submission_detail' ? 'border-primary-container text-white' : 'border-transparent text-gray-400 hover:text-gray-200'}`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <span className={verdict.verdict === 'AC' ? 'text-green-500' : 'text-red-500'}>
                    {getVerdictLabel(verdict.verdict)}
                  </span>
                  <div 
                    className="ml-1 hover:bg-[#334155] rounded p-0.5" 
                    onClick={(e) => {
                      e.stopPropagation();
                      setVerdict(null);
                      if (activeLeftTab === 'submission_detail') setActiveLeftTab('description');
                    }}
                  >
                    <X size={14} className="text-gray-400 hover:text-white" />
                  </div>
                </div>
              </button>
            )}
            <button 
              onClick={() => setActiveLeftTab('submissions')}
              className={`px-4 py-2 text-sm font-medium border-b-2 flex items-center gap-2 ${activeLeftTab === 'submissions' ? 'border-primary-container text-white' : 'border-transparent text-gray-400 hover:text-gray-200'}`}
            >
              <Clock size={16} /> Submissions
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
            {activeLeftTab === 'description' ? (
              <div className="max-w-none flex flex-col gap-6">
                
                <div className="flex flex-wrap gap-2 items-center">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full font-bold text-xs tracking-wider border ${
                    problem.difficulty === 'EASY' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                    problem.difficulty === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
                    'bg-red-500/10 text-red-400 border-red-500/20'
                  }`}>
                    {problem.difficulty}
                  </span>
                  <span className="text-xs text-gray-500 font-mono">Time Limit: {problem.cpuTimeLimit || 2}s</span>
                  <span className="text-xs text-gray-500 font-mono">Memory Limit: {problem.memoryLimit || 256000} KB</span>
                </div>

                <div className="border-b border-[#2d3748] pb-4">
                  <h2 className="text-2xl font-extrabold tracking-tight mb-4">{problem.displayId ? `${problem.displayId}. ` : ''}{problem.title}</h2>
                  <div className="whitespace-pre-wrap text-gray-300 leading-relaxed text-sm mb-6">
                    {problem.statementMd || problem.description}
                  </div>

                  {problem.inputFormat && (
                    <div className="mb-6">
                      <h3 className="text-lg font-bold text-white mb-2">Input Format</h3>
                      <div className="text-gray-300 leading-relaxed text-sm whitespace-pre-wrap">
                        {problem.inputFormat}
                      </div>
                    </div>
                  )}

                  {problem.outputFormat && (
                    <div className="mb-6">
                      <h3 className="text-lg font-bold text-white mb-2">Output Format</h3>
                      <div className="text-gray-300 leading-relaxed text-sm whitespace-pre-wrap">
                        {problem.outputFormat}
                      </div>
                    </div>
                  )}

                  {problem.constraints && (
                    <div className="mb-6">
                      <h3 className="text-sm font-bold text-gray-400 mb-2">Constraints</h3>
                      <div className="bg-[#1e293b] text-gray-300 p-4 rounded-xl border border-[#334155] font-mono text-sm whitespace-pre-wrap">
                        {problem.constraints}
                      </div>
                    </div>
                  )}



                  {problem.explanation && (
                    <div className="mb-6">
                      <h3 className="text-sm font-bold text-gray-400 mb-2">Explanation</h3>
                      <div className="bg-[#1e293b] text-gray-300 p-4 rounded-xl border border-[#334155] text-sm whitespace-pre-wrap leading-relaxed">
                        {problem.explanation}
                      </div>
                    </div>
                  )}
                </div>

                {/* Topics / Tags */}
                {problem.tags && problem.tags.length > 0 && (
                  <div className="border-b border-[#2d3748] pb-4 space-y-3">
                    <h3 className="text-sm font-bold text-gray-400">Topics</h3>
                    <div className="flex flex-wrap gap-2">
                      {problem.tags.map((tag: string) => (
                        <span key={tag} className="px-3 py-1 rounded-full text-xs font-medium bg-[#1e293b] text-gray-300 border border-[#334155]">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}


              </div>
            ) : activeLeftTab === 'submission_detail' && verdict ? (
              <div className="flex flex-col h-full text-center items-center justify-center -mt-10">
                {verdict.verdict === 'AC' ? (
                  <>
                    <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mb-4">
                      <CheckCircle2 size={36} className="text-green-400" />
                    </div>
                    <h3 className="text-2xl font-extrabold text-green-400 mb-1 flex items-center gap-1.5 justify-center">
                      Accepted <Sparkles className="text-yellow-500" size={18} />
                    </h3>
                    <p className="text-sm text-gray-400 mb-8">
                      Passed all {verdict.totalCount ?? ''} testcases.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mb-4">
                      <XCircle size={36} className="text-red-400" />
                    </div>
                    <h3 className="text-2xl font-extrabold text-red-400 mb-1">
                      {getVerdictLabel(verdict.verdict)}
                    </h3>
                    <p className="text-sm text-gray-400 mb-8">
                      {verdict.passedCount != null && verdict.totalCount != null
                        ? `Passed ${verdict.passedCount} of ${verdict.totalCount} testcases.`
                        : 'Your solution did not pass all testcases.'}
                    </p>
                  </>
                )}

                <div className="grid grid-cols-2 gap-6 w-full max-w-sm p-5 bg-[#111827] rounded-2xl border border-[#2d3748] shadow-lg mb-6 text-sm font-mono mx-auto">
                  <div className="text-left">
                    <span className="text-gray-400 text-xs block mb-1">RUNTIME</span>
                    <span className="text-lg font-bold flex items-center gap-1.5 text-white">
                      <Cpu size={16} className="text-primary-container" /> {verdict.runtimeMs ?? '—'} <span className="text-sm font-normal text-gray-500">ms</span>
                    </span>
                  </div>
                  <div className="text-left">
                    <span className="text-gray-400 text-xs block mb-1">MEMORY</span>
                    <span className="text-lg font-bold flex items-center gap-1.5 text-white">
                      <Terminal size={16} className="text-tertiary" /> {verdict.memoryKb ?? '—'} <span className="text-sm font-normal text-gray-500">KB</span>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {recentSubmissions.length > 0 ? (
                  <div className="space-y-3">
                    {recentSubmissions.map((sub: any) => (
                      <div key={sub.id} className="bg-[#222222] rounded-xl border border-[#333] overflow-hidden shadow-sm">
                        <button 
                          onClick={() => handleToggleSubmission(sub.id)}
                          className="w-full flex justify-between items-center p-4 hover:bg-[#2a2a2a] transition-colors text-left"
                        >
                          <div className="flex flex-col gap-1">
                            <span className={`font-bold text-sm ${
                              sub.verdict === 'AC' ? 'text-[#00b8a3]' : 'text-[#ff375f]'
                            }`}>
                              {getVerdictLabel(sub.verdict)}
                            </span>
                            <span className="text-gray-400 text-xs">{new Date(sub.createdAt).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-6">
                            <span className="bg-[#333] px-2.5 py-1 rounded-md text-gray-300 font-mono text-xs">{sub.language}</span>
                            {sub.runtimeMs != null && (
                              <div className="flex flex-col items-end text-xs font-mono">
                                <span className="text-gray-400"><span className="text-gray-300 font-bold">{sub.runtimeMs}</span> ms</span>
                                {sub.memoryKb != null && <span className="text-gray-400"><span className="text-gray-300 font-bold">{sub.memoryKb}</span> KB</span>}
                              </div>
                            )}
                            <div className="text-gray-500 ml-2">
                              {expandedSubmission === sub.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                            </div>
                          </div>
                        </button>
                        
                        {expandedSubmission === sub.id && (
                          <div className="border-t border-[#333] p-4 bg-[#1a1a1a]">
                            <span className="text-xs text-gray-500 block mb-2 font-bold uppercase tracking-wider flex items-center gap-2"><Code2 size={14} /> Submitted Code</span>
                            {loadingSubmissionCode === sub.id ? (
                              <div className="flex justify-center p-4">
                                <Loader2 className="animate-spin text-gray-500" size={24} />
                              </div>
                            ) : (
                              <pre className="text-gray-300 font-mono text-xs overflow-x-auto whitespace-pre-wrap bg-[#111111] p-4 rounded-lg border border-[#222]">
                                {submissionCode[sub.id]}
                              </pre>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-gray-500 text-center py-10">No submissions yet</div>
                )}
              </div>
            )}
          </div>
        </Panel>
        )}

        {!isFullScreen && (
          <PanelResizeHandle className="w-2 bg-[#2d3748] hover:bg-primary-container transition-colors cursor-col-resize flex items-center justify-center relative z-20">
            <div className="w-0.5 h-8 bg-gray-500 rounded" />
          </PanelResizeHandle>
        )}

        {/* Right Side - Code Editor */}
        <Panel defaultSize={isFullScreen ? 100 : 50} minSize={20} className="flex flex-col bg-[#0f1424] relative min-h-0 overflow-hidden">
          {/* Running Spinner Overlay */}
          {isRunning && (
            <div className="absolute inset-0 bg-[#070b16]/70 z-20 flex flex-col items-center justify-center p-8 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-4 bg-[#111827] border border-[#2d3748] px-8 py-6 rounded-2xl shadow-xl">
                <Loader2 className="animate-spin text-primary-container" size={36} />
                <div>
                  <h4 className="font-bold text-center">Evaluating Solution</h4>
                  <p className="text-xs text-gray-400 mt-1">Compiling and executing against testcases...</p>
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
              {isRunning && (
                <div className="absolute inset-0 bg-[#070b16]/50 z-20" />
              )}
                </div>
              </Panel>

              {/* Run Panel - pinned to bottom of editor column */}
              {isRunPanelOpen && (
                <>
                  <PanelResizeHandle className="h-2 bg-[#1e1e1e] border-t border-[#333] hover:bg-primary-container transition-colors cursor-row-resize flex items-center justify-center relative z-20">
                    <div className="h-0.5 w-8 bg-gray-500 rounded" />
                  </PanelResizeHandle>
                  <Panel defaultSize={40} minSize={10} className="flex flex-col relative z-10 font-sans shadow-[0_-8px_30px_rgba(0,0,0,0.5)] bg-[#1e1e1e]">
                
                {/* Header Tabs */}
                <div className="flex items-center gap-1 px-4 pt-2 border-b border-[#333] bg-[#1e1e1e] text-sm">
                  <button 
                    onClick={() => setActiveRunTab('testcases')}
                    className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors ${activeRunTab === 'testcases' ? 'border-primary-container text-white font-medium' : 'border-transparent text-gray-400 hover:text-gray-200'}`}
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
                  ) : activeRunTab === 'testcases' ? (
                    <div className="flex flex-col h-full text-sm">
                      {/* Case Selector Pills */}
                      <div className="flex gap-2 mb-4 overflow-x-auto pb-1 shrink-0">
                        {problem?.testcases?.map((tc: any, idx: number) => (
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
                      {problem?.testcases && problem.testcases[activeTestCaseIndex] ? (
                        <div className="space-y-4">
                          <div>
                            <span className="text-xs text-gray-500 mb-1 block">Input</span>
                            <pre className="bg-[#2a2a2a] p-3 rounded-lg text-gray-200 text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                              {problem.testcases[activeTestCaseIndex].input}
                            </pre>
                          </div>
                          <div>
                            <span className="text-xs text-gray-500 mb-1 block">Expected Output</span>
                            <pre className="bg-[#2a2a2a] p-3 rounded-lg text-gray-400 text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                              {problem.testcases[activeTestCaseIndex].expectedOutput}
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
                      {/* Overall Status */}
                      <div className="flex items-center gap-4 mb-4 shrink-0">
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

                      {/* Case Selector Pills */}
                      <div className="flex gap-2 mb-4 overflow-x-auto pb-1 shrink-0">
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

                      {/* Active Case Details */}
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


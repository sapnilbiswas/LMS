import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/axios';
import ReactMarkdown from 'react-markdown';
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
  Tag,
  Building2,
  X,
  RotateCcw,
  Maximize2
} from 'lucide-react';
import Editor from '@monaco-editor/react';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import { pollSubmissionUntilDone, getVerdictLabel } from '../../hooks/useSubmission';
import { Loader } from '../../components/ui/Loader';
import { useTheme } from '../../contexts/ThemeContext';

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

const COMPANY_DOMAINS: Record<string, string> = {
  'adobe': 'adobe.com',
  'airbnb': 'airbnb.com',
  'amazon': 'amazon.com',
  'apple': 'apple.com',
  'bloomberg': 'bloomberg.com',
  'bytedance': 'bytedance.com',
  'cisco': 'cisco.com',
  'ebay': 'ebay.com',
  'expedia': 'expedia.com',
  'goldman sachs': 'goldmansachs.com',
  'google': 'google.com',
  'hbo': 'hbo.com',
  'linkedin': 'linkedin.com',
  'microsoft': 'microsoft.com',
  'quora': 'quora.com',
  'uber': 'uber.com',
  'meta': 'meta.com',
  'netflix': 'netflix.com',
  'codeforces': 'codeforces.com',
  'yahoo': 'yahoo.com',
  'snapchat': 'snapchat.com',
  'salesforce': 'salesforce.com',
  'paypal': 'paypal.com',
  'oracle': 'oracle.com',
  'intel': 'intel.com',
  'ibm': 'ibm.com',
  'twitter': 'twitter.com',
  'visa': 'visa.com',
  'walmart': 'walmart.com',
  'yandex': 'yandex.com',
  'zillow': 'zillow.com',
  'zoho': 'zoho.com',
  'zoom': 'zoom.us',
  'byte dance': 'bytedance.com',
  'flipkart': 'flipkart.com',
  'make my trip': 'makemytrip.com',
  'makemytrip': 'makemytrip.com',
  'paytm': 'paytm.com',
  'zomato': 'zomato.com',
  'swiggy': 'swiggy.com',
  'morgan stanley': 'morganstanley.com',
  'jpmorgan': 'jpmorgan.com',
  'jp morgan': 'jpmorgan.com',
  'samsung': 'samsung.com',
  'intuit': 'intuit.com',
  'atlassian': 'atlassian.com',
  'nutanix': 'nutanix.com',
  'arcesium': 'arcesium.com',
  'servicenow': 'servicenow.com',
  'visa inc': 'visa.com',
  'shopee': 'shopee.com',
  'tcs': 'tcs.com',
  'infosys': 'infosys.com',
  'wipro': 'wipro.com',
  'cognizant': 'cognizant.com',
  'accenture': 'accenture.com',
  'capgemini': 'capgemini.com',
  'hcl': 'hcltech.com',
  'tech mahindra': 'techmahindra.com',
  'mindtree': 'mindtree.com',
  'mphasis': 'mphasis.com',
  'larsen & toubro': 'larsentoubro.com',
};

export function PracticeSolve() {
  const { theme } = useTheme();
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [selectedLang, setSelectedLang] = useState('cpp');
  const [code, setCode] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [verdict, setVerdict] = useState<any>(null);

  const [isCompiling, setIsCompiling] = useState(false);
  
  const { data: problem, isLoading: loading } = useQuery({
    queryKey: ['problem', id],
    queryFn: async () => {
      const { data } = await api.get(`/problems/${id}`);
      return data;
    },
    enabled: !!id
  });

  const { data: recentSubmissions = [] } = useQuery({
    queryKey: ['recentSubmissions', id],
    queryFn: async () => {
      const { data } = await api.get(`/submissions?problemId=${id}`);
      return data?.data || [];
    },
    enabled: !!id
  });

  const hasMarkdownSections = problem?.description?.includes('## ') || problem?.statementMd?.includes('## ');

  const [runResults, setRunResults] = useState<any[] | null>(null);
  const [isRunPanelOpen, setIsRunPanelOpen] = useState(true);
  
  const [activeRunTab, setActiveRunTab] = useState<'testcases' | 'result'>('testcases');
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [activeTestCaseIndex, setActiveTestCaseIndex] = useState(0);
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const [isProblemListOpen, setIsProblemListOpen] = useState(false);
  const [problemSearch, setProblemSearch] = useState('');
  const [problemListPage, setProblemListPage] = useState(1);
  const PROBLEMS_PER_PAGE = 10;

  const { data: allProblems = [] } = useQuery({
    queryKey: ['allProblems'],
    queryFn: async () => {
      const res = await api.get('/problems?limit=1000');
      return res.data?.data || [];
    },
    enabled: isProblemListOpen
  });

  useEffect(() => {
    setProblemListPage(1);
  }, [problemSearch]);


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
    if (problem && id) {
      const storageKey = `code_${id}_${selectedLang}`;
      const savedCode = localStorage.getItem(storageKey);
      if (savedCode) {
        setCode(savedCode);
      } else {
        setCode(LANGUAGE_TEMPLATES[selectedLang]?.template || '');
      }
    }
  }, [selectedLang, problem, id]);

  const handleResetCode = () => {
    if (window.confirm('Are you sure you want to reset your code? This will erase your current work.')) {
      const defaultCode = LANGUAGE_TEMPLATES[selectedLang]?.template || '';
      setCode(defaultCode);
      if (problem && id) {
        localStorage.removeItem(`code_${id}_${selectedLang}`);
      }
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
      queryClient.invalidateQueries({ queryKey: ['recentSubmissions', id] });
    } catch (err: any) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to submit code');
    } finally {
      setIsRunning(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-background text-on-surface">
        <Loader fullScreen={false} message="Loading Problem Workspace..." />
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-background text-on-surface p-8">
        <XCircle className="text-red-500 mb-4" size={48} />
        <h2 className="text-2xl font-bold mb-2">Problem Not Found</h2>
        <Link to="/app/practice" className="text-primary hover:underline font-bold flex items-center gap-1">
          <ArrowLeft size={16} /> Back to Practice Archive
        </Link>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-background text-on-surface relative">
      {/* Workspace Header */}
      <header className="shrink-0 p-4 border-b border-outline-variant bg-surface flex flex-col sm:flex-row gap-4 justify-between items-center z-10 relative">
        <div className="flex items-center gap-4">
          <Link to="/app/practice" className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-gray-800 rounded-full transition-all">
            <ArrowLeft size={20} />
          </Link>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsProblemListOpen(!isProblemListOpen)}
              className="flex items-center gap-2 text-sm font-semibold text-on-surface hover:text-on-surface bg-surface-container hover:bg-surface-container px-3 py-1.5 rounded-lg transition-colors border border-outline-variant"
            >
              <List size={16} /> Problem List <ChevronDown size={14} className="ml-1" />
            </button>
            
          </div>

          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Code2 className="text-primary" /> {problem.displayId ? `${problem.displayId}. ` : ''}{problem.title}
            </h1>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <select 
            value={selectedLang}
            onChange={(e) => setSelectedLang(e.target.value)}
            disabled={isRunning}
            className="bg-surface-container text-on-surface border border-outline-variant rounded-xl px-4 py-2 text-sm font-semibold outline-none focus:border-primary-container disabled:opacity-50"
          >
            <option value="cpp">C++ 17 (GCC)</option>
            <option value="python">Python (3.8.1)</option>
            <option value="java">Java (OpenJDK 17)</option>
            <option value="javascript">JavaScript (Node.js)</option>
          </select>

          <button 
            onClick={handleRun}
            disabled={isRunning || isCompiling}
            className="px-5 py-2 bg-surface-container border border-outline-variant rounded-xl font-bold flex items-center gap-2 hover:bg-surface-container transition-all disabled:opacity-50"
          >
            {isCompiling ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />} Run Code
          </button>
          
          <button 
            onClick={handleSubmit}
            disabled={isRunning || isCompiling}
            className="px-5 py-2 bg-primary hover:bg-primary-container text-on-primary rounded-xl font-bold flex items-center gap-2 transition-all shadow-md shadow-primary/20 disabled:opacity-50"
          >
            {isRunning ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Submit
          </button>
        </div>
      </header>

      {/* Problem List Dropdown */}
      {isProblemListOpen && (
        <div className="absolute top-[65px] left-16 w-[450px] max-w-[90vw] bg-surface z-50 rounded-xl shadow-2xl flex flex-col h-[70vh] border border-outline-variant overflow-hidden">
          <div className="p-3 border-b border-outline-variant bg-surface">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" size={16} />
              <input 
                type="text" 
                placeholder="Search problems..." 
                value={problemSearch}
                onChange={(e) => setProblemSearch(e.target.value)}
                className="w-full bg-surface text-on-surface border border-outline-variant rounded-md pl-9 pr-4 py-1.5 text-sm focus:border-primary-container outline-none placeholder:text-on-surface-variant"
              />
            </div>
          </div>
          <div className="flex-1 flex flex-col min-h-0 bg-surface">
            {(() => {
              const filteredProblems = allProblems.filter((p: any) => p.title.toLowerCase().includes(problemSearch.toLowerCase()) || p.displayId?.toString().includes(problemSearch));
              const totalPages = Math.ceil(filteredProblems.length / PROBLEMS_PER_PAGE) || 1;
              const paginatedProblems = filteredProblems.slice((problemListPage - 1) * PROBLEMS_PER_PAGE, problemListPage * PROBLEMS_PER_PAGE);
              
              return (
                <>
                  <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {paginatedProblems.map((p: any) => {
                      const isActive = p.id === problem?.id;
                      const isSolved = p.status === 'SOLVED';
                      
                      return (
                        <Link 
                          key={p.id} 
                          to={`/app/practice/${p.id}`} 
                          onClick={() => setIsProblemListOpen(false)}
                          className={`flex justify-between items-center px-4 py-3 hover:bg-surface-container/50 transition-colors group`}
                        >
                          <div className="flex items-center gap-2 flex-1 min-w-0 mr-4">
                            <div className="w-4 h-4 flex items-center justify-center shrink-0">
                              {isSolved ? (
                                <CheckCircle2 size={14} className="text-green-500" />
                              ) : null}
                            </div>
                            <span className={`text-sm font-semibold truncate transition-colors ${isActive ? 'text-primary' : 'text-on-surface group-hover:text-on-surface'}`}>
                              {p.displayId ? `${p.displayId}. ` : ''}{p.title}
                            </span>
                          </div>
                          
                          <span className={`text-[12px] font-bold shrink-0 ${
                            p.difficulty === 'EASY' ? 'text-[#00b8a3]' :
                            p.difficulty === 'MEDIUM' ? 'text-[#ffc01e]' :
                            'text-[#ff375f]'
                          }`}>
                            {p.difficulty === 'MEDIUM' ? 'Med.' : p.difficulty === 'EASY' ? 'Easy' : 'Hard'}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                  {totalPages > 1 && (
                    <div className="flex justify-between items-center p-3 border-t border-outline-variant shrink-0">
                      <button 
                        disabled={problemListPage === 1}
                        onClick={(e) => { e.preventDefault(); setProblemListPage(p => p - 1); }}
                        className="px-3 py-1.5 bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold rounded-lg disabled:opacity-50 transition-colors"
                      >
                        Previous
                      </button>
                      <span className="text-xs text-on-surface-variant font-bold">Page {problemListPage} of {totalPages}</span>
                      <button 
                        disabled={problemListPage === totalPages}
                        onClick={(e) => { e.preventDefault(); setProblemListPage(p => p + 1); }}
                        className="px-3 py-1.5 bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold rounded-lg disabled:opacity-50 transition-colors"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Main split view */}
      <PanelGroup orientation="horizontal" className="flex-1 overflow-hidden relative min-h-0">
        
        {/* Left Side - Description / Submissions */}
        {!isFullScreen && (
          <Panel defaultSize={50} minSize={20} className="flex flex-col bg-background min-h-0">
          <div className="flex bg-surface border-b border-outline-variant px-2 pt-2 shrink-0">
            <button 
              onClick={() => setActiveLeftTab('description')}
              className={`px-4 py-2 text-sm font-medium border-b-2 flex items-center gap-2 ${activeLeftTab === 'description' ? 'border-primary-container text-on-surface' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
            >
              <FileText size={16} /> Description
            </button>
            {verdict && (
              <button 
                onClick={() => setActiveLeftTab('submission_detail')}
                className={`px-4 py-2 text-sm font-medium border-b-2 flex items-center gap-2 ${activeLeftTab === 'submission_detail' ? 'border-primary-container text-on-surface' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <span className={verdict.verdict === 'AC' ? 'text-green-500' : 'text-red-500'}>
                    {getVerdictLabel(verdict.verdict)}
                  </span>
                  <div 
                    className="ml-1 hover:bg-surface-container-high rounded p-0.5" 
                    onClick={(e) => {
                      e.stopPropagation();
                      setVerdict(null);
                      if (activeLeftTab === 'submission_detail') setActiveLeftTab('description');
                    }}
                  >
                    <X size={14} className="text-on-surface-variant hover:text-on-surface" />
                  </div>
                </div>
              </button>
            )}
            <button 
              onClick={() => setActiveLeftTab('submissions')}
              className={`px-4 py-2 text-sm font-medium border-b-2 flex items-center gap-2 ${activeLeftTab === 'submissions' ? 'border-primary-container text-on-surface' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
            >
              <Clock size={16} /> Submissions
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
            {activeLeftTab === 'description' ? (
              <div className="max-w-none flex flex-col gap-6">
                
                <div className="flex flex-wrap gap-3 items-center">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-md font-bold text-[11px] uppercase tracking-wider border shadow-sm ${
                    problem.difficulty === 'EASY' ? 'bg-[#00b8a3]/10 text-[#00b8a3] border-[#00b8a3]/30 dark:bg-[#00b8a3]/20 dark:border-[#00b8a3]/40' :
                    problem.difficulty === 'MEDIUM' ? 'bg-[#ffc01e]/10 text-[#ffc01e] border-[#ffc01e]/30 dark:bg-[#ffc01e]/20 dark:border-[#ffc01e]/40' :
                    'bg-[#ff375f]/10 text-[#ff375f] border-[#ff375f]/30 dark:bg-[#ff375f]/20 dark:border-[#ff375f]/40'
                  }`}>
                    {problem.difficulty}
                  </span>
                  
                  <div className="flex items-center gap-3 text-xs text-on-surface-variant font-medium bg-surface-container-low px-3 py-1.5 rounded-md">
                    <span className="flex items-center gap-1.5"><Clock size={13} className="text-primary" /> {problem.cpuTimeLimit || 2}s</span>
                    <div className="w-[1px] h-3 bg-outline-variant" />
                    <span className="flex items-center gap-1.5"><Terminal size={13} className="text-primary" /> {problem.memoryLimit || 256000} KB</span>
                  </div>
                </div>

                <div>
                  <h2 className="text-[22px] font-bold tracking-tight mb-5 text-on-surface">
                    {problem.displayId ? `${problem.displayId}. ` : ''}{problem.title}
                  </h2>
                  <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:text-on-surface/90 prose-headings:font-semibold prose-p:text-on-surface/80 prose-p:leading-relaxed prose-a:text-primary prose-a:no-underline hover:prose-a:underline prose-strong:text-on-surface prose-strong:font-semibold prose-code:text-on-surface prose-code:bg-surface-container prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:text-[13px] prose-code:font-mono prose-code:before:content-none prose-code:after:content-none prose-pre:bg-surface-container-low prose-pre:text-on-surface mb-2 [&>h1]:hidden [&>*:first-child]:mt-0 [&>h2]:mt-8 [&>h2]:mb-3 [&>h2]:text-[17px] [&>h3]:mt-6 [&>h3]:mb-2 [&>h3]:text-[15px] [&>ul]:mt-2 [&>ul]:mb-4 [&>ul>li]:my-0.5 [&>p]:mb-4">
                    <ReactMarkdown>{problem.statementMd || problem.description || ''}</ReactMarkdown>
                  </div>

                  {!hasMarkdownSections && (
                    <>
                      {problem.inputFormat && (
                        <div className="mb-4">
                      <h3 className="font-bold text-on-surface mb-1">Input Format</h3>
                      <div className="text-on-surface leading-relaxed text-sm whitespace-pre-wrap bg-surface-container/50 p-3 rounded-lg">
                        {problem.inputFormat}
                      </div>
                    </div>
                  )}

                  {problem.outputFormat && (
                    <div className="mb-4">
                      <h3 className="font-bold text-on-surface mb-1">Output Format</h3>
                      <div className="text-on-surface leading-relaxed text-sm whitespace-pre-wrap bg-surface-container/50 p-3 rounded-lg">
                        {problem.outputFormat}
                      </div>
                    </div>
                  )}

                  {problem.constraints && (
                    <div className="mb-4">
                      <h3 className="font-bold text-on-surface-variant mb-1">Constraints</h3>
                      <div className="bg-surface-container/50 text-on-surface p-3 rounded-lg border border-outline-variant font-mono text-sm whitespace-pre-wrap">
                        {problem.constraints}
                      </div>
                    </div>
                  )}



                  {problem.explanation && (
                    <div className="mb-4">
                      <h3 className="font-bold text-on-surface-variant mb-1">Explanation</h3>
                      <div className="bg-surface-container/50 text-on-surface p-3 rounded-lg border border-outline-variant text-sm whitespace-pre-wrap leading-relaxed">
                        {problem.explanation}
                      </div>
                    </div>
                  )}
                  </>
                 )}
                </div>

                {problem.tags && problem.tags.length > 0 && (() => {
                  const companyTags = problem.tags.filter((tag: string) => !!COMPANY_DOMAINS[tag.toLowerCase()]);
                  const topicTags = problem.tags.filter((tag: string) => !COMPANY_DOMAINS[tag.toLowerCase()]);
                  
                  return (
                    <div className="space-y-6 pt-2">
                      {topicTags.length > 0 && (
                        <div className="space-y-3">
                          <h3 className="text-[13px] font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-2">
                            <Tag size={14} /> Topics
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {topicTags.map((tag: string) => (
                              <span key={tag} className="px-3 py-1 rounded-md text-[13px] font-medium bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors cursor-default border border-transparent hover:border-outline-variant">
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {companyTags.length > 0 && (
                        <div className="space-y-3">
                          <h3 className="text-[13px] font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-2">
                            <Building2 size={14} /> Companies
                          </h3>
                          <div className="flex flex-wrap gap-3">
                            {companyTags.map((tag: string) => {
                              const domain = COMPANY_DOMAINS[tag.toLowerCase()];
                              return (
                                <div key={tag} className="relative group cursor-pointer flex items-center justify-center p-2 rounded-xl bg-surface-container-low hover:bg-surface-container transition-all border border-transparent hover:border-outline-variant">
                                  <img 
                                    src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`} 
                                    alt={tag} 
                                    className="w-6 h-6 object-contain rounded-md"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                      (e.target as HTMLElement).nextElementSibling!.classList.remove('hidden');
                                    }}
                                  />
                                  <span className="hidden text-sm font-medium text-on-surface px-1">{tag}</span>
                                  
                                  {/* Tooltip */}
                                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 bg-inverse-surface text-inverse-on-surface text-[11px] font-bold rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none shadow-lg z-10">
                                    {tag}
                                    <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-inverse-surface" />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}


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
                      {getVerdictLabel(verdict.verdict)}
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
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {recentSubmissions.length > 0 ? (
                  <div className="space-y-3">
                    {recentSubmissions.map((sub: any) => (
                      <div key={sub.id} className="bg-surface rounded-xl border border-outline-variant overflow-hidden shadow-sm">
                        <button 
                          onClick={() => handleToggleSubmission(sub.id)}
                          className="w-full flex justify-between items-center p-4 hover:bg-surface-container transition-colors text-left"
                        >
                          <div className="flex flex-col gap-1">
                            <span className={`font-bold text-sm ${
                              sub.verdict === 'AC' ? 'text-emerald-600 dark:text-[#00b8a3]' : 'text-rose-600 dark:text-[#ff375f]'
                            }`}>
                              {getVerdictLabel(sub.verdict)}
                            </span>
                            <span className="text-on-surface-variant text-xs">{new Date(sub.createdAt).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-6">
                            <span className="bg-surface-container-high px-2.5 py-1 rounded-md text-on-surface font-mono text-xs">{sub.language}</span>
                            {sub.runtimeMs != null && (
                              <div className="flex flex-col items-end text-xs font-mono">
                                <span className="text-on-surface-variant"><span className="text-on-surface font-bold">{sub.runtimeMs}</span> ms</span>
                                {sub.memoryKb != null && <span className="text-on-surface-variant"><span className="text-on-surface font-bold">{sub.memoryKb}</span> KB</span>}
                              </div>
                            )}
                            <div className="text-on-surface-variant ml-2">
                              {expandedSubmission === sub.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                            </div>
                          </div>
                        </button>
                        
                        {expandedSubmission === sub.id && (
                          <div className="border-t border-outline-variant p-4 bg-surface">
                            <span className="text-xs text-on-surface-variant block mb-2 font-bold uppercase tracking-wider flex items-center gap-2"><Code2 size={14} /> Submitted Code</span>
                            {loadingSubmissionCode === sub.id ? (
                              <div className="flex justify-center p-4">
                                <Loader2 className="animate-spin text-on-surface-variant" size={24} />
                              </div>
                            ) : (
                              <pre className="text-on-surface font-mono text-xs overflow-x-auto whitespace-pre-wrap bg-surface p-4 rounded-lg border border-outline-variant">
                                {submissionCode[sub.id]}
                              </pre>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-on-surface-variant text-center py-10">No submissions yet</div>
                )}
              </div>
            )}
          </div>
        </Panel>
        )}

        {!isFullScreen && (
          <PanelResizeHandle className="w-2 bg-surface-container hover:bg-primary-container transition-colors cursor-col-resize flex items-center justify-center relative z-20">
            <div className="w-0.5 h-8 bg-gray-500 rounded" />
          </PanelResizeHandle>
        )}

        {/* Right Side - Code Editor */}
        <Panel defaultSize={isFullScreen ? 100 : 50} minSize={20} className="flex flex-col bg-background relative min-h-0 overflow-hidden">
          {/* Running Spinner Overlay */}
          {isRunning && (
            <div className="absolute inset-0 bg-background/70 z-20 flex flex-col items-center justify-center p-8 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-4 bg-surface border border-outline-variant px-8 py-6 rounded-2xl shadow-xl">
                <Loader2 className="animate-spin text-primary" size={36} />
                <div>
                  <h4 className="font-bold text-center">Evaluating Solution</h4>
                  <p className="text-xs text-on-surface-variant mt-1">Compiling and executing against testcases...</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between p-3 bg-surface border-b border-outline-variant text-xs font-semibold text-on-surface-variant">
            <div className="flex items-center gap-2">
              <span className="text-primary">Source Editor</span>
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
                <div ref={editorContainerRef} className="flex-1 min-h-0 relative">
              <Editor
                height="100%"
                theme={theme === 'light' ? 'light' : 'vs-dark'}
                language={selectedLang === 'cpp' ? 'cpp' : selectedLang}
                value={code}
                onChange={(val) => {
                  const newCode = val || '';
                  setCode(newCode);
                  if (problem && id) {
                    localStorage.setItem(`code_${id}_${selectedLang}`, newCode);
                  }
                }}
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
                <div className="absolute inset-0 bg-background/50 z-20" />
              )}
                </div>
              </Panel>

              {/* Run Panel - pinned to bottom of editor column */}
              {isRunPanelOpen && (
                <>
                  <PanelResizeHandle className="h-2 bg-surface border-t border-outline-variant hover:bg-primary-container transition-colors cursor-row-resize flex items-center justify-center relative z-20">
                    <div className="h-0.5 w-8 bg-gray-500 rounded" />
                  </PanelResizeHandle>
                  <Panel defaultSize={40} minSize={10} className="flex flex-col relative z-10 font-sans shadow-[0_-8px_30px_rgba(0,0,0,0.5)] bg-surface">
                
                {/* Header Tabs */}
                <div className="flex items-center gap-1 px-4 pt-2 border-b border-outline-variant bg-surface text-sm">
                  <button 
                    onClick={() => setActiveRunTab('testcases')}
                    className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors ${activeRunTab === 'testcases' ? 'border-primary-container text-on-surface font-medium' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
                  >
                    <CheckCircle2 size={16} /> Testcase
                  </button>
                  <button 
                    onClick={() => setActiveRunTab('result')}
                    className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors ${activeRunTab === 'result' ? 'border-primary-container text-on-surface font-medium' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
                  >
                    <Terminal size={16} /> Test Result
                  </button>
                  <div className="flex-1" />
                  <button onClick={() => setIsRunPanelOpen(false)} className="text-on-surface-variant hover:text-on-surface pb-2">
                    <XCircle size={18} />
                  </button>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-4 scrollbar-thin bg-surface">
                  {isCompiling ? (
                    <div className="h-full flex flex-col items-center justify-center text-on-surface-variant">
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
                              activeTestCaseIndex === idx ? 'bg-surface-container-high text-on-surface' : 'bg-surface text-on-surface-variant hover:bg-surface-container'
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
                            <span className="text-xs text-on-surface-variant mb-1 block">Input</span>
                            <pre className="bg-surface-container p-3 rounded-lg text-on-surface text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                              {problem.testcases[activeTestCaseIndex].input}
                            </pre>
                          </div>
                          <div>
                            <span className="text-xs text-on-surface-variant mb-1 block">Expected Output</span>
                            <pre className="bg-surface-container p-3 rounded-lg text-on-surface-variant text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                              {problem.testcases[activeTestCaseIndex].expectedOutput}
                            </pre>
                          </div>
                        </div>
                      ) : (
                        <div className="text-on-surface-variant">No sample testcases available.</div>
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
                        <span className="text-on-surface-variant text-sm mt-1">
                          {runResults.filter(isCasePassed).length}/{runResults.length} testcases passed
                        </span>
                        <span className="text-on-surface-variant text-sm mt-1">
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
                              activeTestCaseIndex === idx ? 'bg-surface-container-high text-on-surface' : 'bg-surface text-on-surface-variant hover:bg-surface-container'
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
                              <span className="text-xs text-on-surface-variant mb-1 block">Compiler Output</span>
                              <pre className="bg-surface-container p-3 rounded-lg text-red-400 text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                                {activeResult.compile_output}
                              </pre>
                            </div>
                          )}

                          <div>
                            <span className="text-xs text-on-surface-variant mb-1 block">Input</span>
                            <pre className="bg-surface-container p-3 rounded-lg text-on-surface text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                              {activeResult.input}
                            </pre>
                          </div>
                          <div>
                            <span className="text-xs text-on-surface-variant mb-1 block">Output</span>
                            <pre className={`bg-surface-container p-3 rounded-lg text-sm font-mono overflow-x-auto whitespace-pre-wrap ${
                              activePassed ? 'text-green-400' : 'text-red-400'
                            }`}>
                              {activeResult.stdout?.trim() || '(no output)'}
                            </pre>
                          </div>
                          {!activeResult.isCustom && (
                            <div>
                              <span className="text-xs text-on-surface-variant mb-1 block">Expected</span>
                              <pre className="bg-surface-container p-3 rounded-lg text-green-400 text-sm font-mono overflow-x-auto whitespace-pre-wrap">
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
                    <div className="h-full flex items-center justify-center text-on-surface-variant text-sm">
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


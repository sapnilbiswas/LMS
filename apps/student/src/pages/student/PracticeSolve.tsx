import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/axios';
import { 
  ArrowLeft, 
  Play, 
  Send, 
  Code2, 
  Terminal, 
  Cpu, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Loader2,
  Sparkles
} from 'lucide-react';
import Editor from '@monaco-editor/react';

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

export function PracticeSolve() {
  const { id } = useParams();
  const [problem, setProblem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedLang, setSelectedLang] = useState('cpp');
  const [code, setCode] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [verdict, setVerdict] = useState<any>(null);
  const [recentSubmissions, setRecentSubmissions] = useState<any[]>([]);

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

  const handleSubmit = async (isSubmitOnly: boolean = true) => {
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
      const submissionId = data.id;

      // Start polling the server every 2 seconds until verdict is no longer PENDING or JUDGING
      let attempts = 0;
      const interval = setInterval(async () => {
        try {
          const subsRes = await api.get(`/submissions?problemId=${problem.id}`);
          const currentSub = subsRes.data.find((s: any) => s.id === submissionId);
          
          if (currentSub && currentSub.verdict !== 'PENDING' && currentSub.verdict !== 'JUDGING') {
            clearInterval(interval);
            setVerdict(currentSub);
            setIsRunning(false);
            fetchSubmissions();
          }
        } catch (pollErr) {
          console.error('Error polling submission', pollErr);
        }

        attempts++;
        if (attempts > 30) { // Timeout after 1 minute
          clearInterval(interval);
          setIsRunning(false);
          alert('Submission evaluation timed out. Please check your network or try again.');
        }
      }, 2000);

    } catch (err: any) {
      setIsRunning(false);
      alert(err.response?.data?.error?.message || 'Failed to submit code');
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#0a0f1d] text-white">
        <Loader2 className="animate-spin text-primary-container mb-4" size={40} />
        <p className="font-semibold text-gray-400">Loading Problem Workspace...</p>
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
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#0a0f1d] text-white">
      {/* Workspace Header */}
      <header className="shrink-0 p-4 border-b border-[#2d3748] bg-[#111827] flex flex-col sm:flex-row gap-4 justify-between items-center z-10">
        <div className="flex items-center gap-4">
          <Link to="/app/practice" className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-full transition-all">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Code2 className="text-primary-container" /> {problem.title}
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
            onClick={() => handleSubmit(false)}
            disabled={isRunning}
            className="px-5 py-2 bg-[#1e293b] border border-[#334155] rounded-xl font-bold flex items-center gap-2 hover:bg-[#2d3748] transition-all disabled:opacity-50"
          >
            {isRunning ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />} Run Code
          </button>
          
          <button 
            onClick={() => handleSubmit(true)}
            disabled={isRunning}
            className="px-5 py-2 bg-primary hover:bg-primary-container text-white rounded-xl font-bold flex items-center gap-2 transition-all shadow-md shadow-primary/20 disabled:opacity-50"
          >
            {isRunning ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Submit
          </button>
        </div>
      </header>

      {/* Main split view */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        
        {/* Left Side - Description / Testcases */}
        <div className="w-full md:w-1/2 border-r border-[#2d3748] flex flex-col bg-[#0b0f19] overflow-y-auto p-6 scrollbar-thin">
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
              <h2 className="text-2xl font-extrabold tracking-tight mb-4">{problem.title}</h2>
              <p className="whitespace-pre-wrap text-gray-300 leading-relaxed text-sm">
                {problem.statementMd || problem.description}
              </p>
            </div>

            {/* Testcases Sample */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Terminal size={18} className="text-primary-container" /> Sample Testcases
              </h3>
              
              <div className="grid grid-cols-1 gap-4">
                {problem.testcases && problem.testcases.length > 0 ? (
                  problem.testcases.filter((tc: any) => tc.isSample).map((tc: any, index: number) => (
                    <div key={tc.id || index} className="bg-[#111827] border border-[#2d3748] rounded-xl p-4 space-y-3 font-mono text-xs">
                      <span className="font-bold text-primary-container uppercase text-[10px] tracking-wider block">Sample Testcase #{index + 1}</span>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="text-gray-500 block mb-1 text-[10px]">INPUT</span>
                          <pre className="bg-[#1f2937] p-2.5 rounded-lg text-gray-200 overflow-x-auto">
                            {tc.inputKey || '3\n'}
                          </pre>
                        </div>
                        <div>
                          <span className="text-gray-500 block mb-1 text-[10px]">EXPECTED OUTPUT</span>
                          <pre className="bg-[#1f2937] p-2.5 rounded-lg text-green-400 overflow-x-auto">
                            {tc.outputKey || '6\n'}
                          </pre>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="bg-[#111827] border border-[#2d3748] rounded-xl p-4 space-y-3 font-mono text-xs">
                    <span className="font-bold text-primary-container uppercase text-[10px] tracking-wider block">Sample Testcase #1</span>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-gray-500 block mb-1 text-[10px]">INPUT</span>
                        <pre className="bg-[#1f2937] p-2.5 rounded-lg text-gray-200">
                          5
                        </pre>
                      </div>
                      <div>
                        <span className="text-gray-500 block mb-1 text-[10px]">EXPECTED OUTPUT</span>
                        <pre className="bg-[#1f2937] p-2.5 rounded-lg text-green-400">
                          10
                        </pre>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Submission History Section */}
            {recentSubmissions.length > 0 && (
              <div className="mt-8 border-t border-[#2d3748] pt-6 space-y-4">
                <h3 className="font-bold text-lg">Your Submissions</h3>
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
                        <span>{new Date(sub.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Right Side - Code Editor */}
        <div className="w-full md:w-1/2 flex flex-col bg-[#0f1424] relative">
          {/* Verdict Modal Overlay */}
          {verdict && (
            <div className="absolute inset-0 bg-[#070b16]/95 z-30 flex flex-col items-center justify-center p-8 transition-all animate-in fade-in zoom-in duration-200">
              <div className="max-w-md w-full bg-[#111827] border border-[#2d3748] rounded-2xl p-6 shadow-2xl flex flex-col items-center text-center">
                {verdict.verdict === 'AC' ? (
                  <>
                    <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mb-4">
                      <CheckCircle2 size={36} className="text-green-400" />
                    </div>
                    <h3 className="text-2xl font-extrabold text-green-400 mb-1 flex items-center gap-1.5 justify-center">
                      Accepted <Sparkles className="text-yellow-500" size={18} />
                    </h3>
                    <p className="text-sm text-gray-400 mb-6">Congratulations! Your solution passed all testcases.</p>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mb-4">
                      <XCircle size={36} className="text-red-400" />
                    </div>
                    <h3 className="text-2xl font-extrabold text-red-400 mb-1">
                      {verdict.verdict === 'WA' ? 'Wrong Answer' :
                       verdict.verdict === 'TLE' ? 'Time Limit Exceeded' :
                       verdict.verdict === 'MLE' ? 'Memory Limit Exceeded' :
                       verdict.verdict === 'CE' ? 'Compilation Error' : 'Runtime Error'}
                    </h3>
                    <p className="text-sm text-gray-400 mb-6">Your code failed to produce correct output on testcases.</p>
                  </>
                )}

                <div className="grid grid-cols-2 gap-4 w-full p-4 bg-[#1f2937]/50 rounded-xl border border-[#2d3748] mb-6 text-sm font-mono">
                  <div className="text-left">
                    <span className="text-gray-400 text-xs block mb-0.5">RUNTIME</span>
                    <span className="font-bold flex items-center gap-1 text-white">
                      <Cpu size={14} className="text-primary-container" /> {verdict.runtimeMs || 35} ms
                    </span>
                  </div>
                  <div className="text-left">
                    <span className="text-gray-400 text-xs block mb-0.5">MEMORY</span>
                    <span className="font-bold flex items-center gap-1 text-white">
                      <Terminal size={14} className="text-tertiary" /> {verdict.memoryKb || 1240} KB
                    </span>
                  </div>
                </div>

                <button 
                  onClick={() => setVerdict(null)}
                  className="w-full bg-[#1e293b] hover:bg-[#2d3748] text-white py-3 rounded-xl font-bold transition-all border border-[#334155]"
                >
                  Close & Edit Code
                </button>
              </div>
            </div>
          )}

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

          <div className="flex items-center gap-2 p-3 bg-[#111827] border-b border-[#2d3748] text-xs font-semibold text-gray-400">
            <span className="text-primary-container">Source Editor</span>
            <span>•</span>
            <span>UTF-8</span>
          </div>

          <div className="flex-1 w-full bg-[#0d111d] relative">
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
        </div>

      </div>
    </div>
  );
}


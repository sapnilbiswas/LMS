import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../../api/axios';
import { ArrowLeft, Save, Play, Upload, Trash2, Terminal, Plus, Link as LinkIcon, Loader2, HelpCircle, Download, FileText, Code, List, FileSignature, Sparkles } from 'lucide-react';
import { Loader } from '../../components/ui/Loader';
import JSZip from 'jszip';
import toast from 'react-hot-toast';
import TurndownService from 'turndown';



export function ProblemEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [problem, setProblem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isPlatformLink, setIsPlatformLink] = useState(false);
  const [isScraping, setIsScraping] = useState(false);

  useEffect(() => {
    if (id === 'new') {
      setProblem({
        title: '',
        statementMd: '',
        inputFormat: '',
        outputFormat: '',
        constraints: '',
        explanation: '',
        difficulty: 'EASY',
        tags: [],
        testcases: [],
        url: ''
      });
      setIsPlatformLink(false);
      setLoading(false);
    } else {
      fetchProblem();
    }
  }, [id]);

  const fetchProblem = async () => {
    try {
      const { data } = await api.get(`/admin/problems/${id}`);
      setProblem(data);
      if (data.url) setIsPlatformLink(true);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };



  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const handleSave = async () => {
    if (!problem.title || !problem.statementMd) {
      return toast.error('Title and Statement are required');
    }

    setSaving(true);
    try {
      const payload = { ...problem };
      if (isPlatformLink) {
        payload.inputFormat = null;
        payload.outputFormat = null;
        payload.constraints = null;
        payload.explanation = null;
      }

      let problemId = id;
      if (id === 'new') {
        const { data } = await api.post('/admin/problems', payload);
        problemId = data.id;
      } else {
        await api.patch(`/admin/problems/${id}`, payload);
      }

      if (problem.testcases && problem.testcases.length > 0) {
        await api.post(`/admin/problems/${problemId}/testcases`, { cases: problem.testcases });
      }

      toast.success('Problem and testcases saved successfully');
      if (id === 'new') {
        navigate('/admin/problems');
      } else {
        setSaving(false);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.error?.message || 'Failed to save problem');
      setSaving(false);
    }
  };

  const handleUrlChange = async (url: string) => {
    setProblem((prev: any) => ({ ...prev, url }));
    if (!url || !url.startsWith('http')) return;

    setIsScraping(true);
    try {
      const turndownService = new TurndownService();
      if (url.includes('leetcode.com')) {
        const match = url.match(/problems\/([^\/]+)/);
        if (match && match[1]) {
          const { data } = await api.get(`/student/scrape-leetcode?slug=${match[1]}`);
          if (data) {
            const newTags = new Set(problem?.tags || []);
            if (data.topicTags) data.topicTags.forEach((t: any) => newTags.add(t.name));
            if (data.companies) data.companies.forEach((c: string) => newTags.add(c));
            
            setProblem((prev: any) => ({
              ...prev,
              title: data.questionTitle,
              difficulty: data.difficulty === 'Easy' ? 'EASY' : data.difficulty === 'Hard' ? 'HARD' : 'MEDIUM',
              statementMd: data.question ? turndownService.turndown(data.question) : prev.statementMd,
              tags: Array.from(newTags)
            }));
          }
        }
      } else if (url.includes('naukri.com/code360') || url.includes('codingninjas.com')) {
        const match = url.match(/problems\/([^\/\?]+)/);
        if (match && match[1]) {
          const { data } = await api.get(`/student/scrape-code360?slug=${match[1]}`);
          if (data?.data?.offerable?.problem) {
            const prob = data.data.offerable.problem;
            setProblem((prev: any) => ({
              ...prev,
              title: prob.name,
              difficulty: prob.difficulty === 'EASY' ? 'EASY' : prob.difficulty === 'HARD' ? 'HARD' : 'MEDIUM',
              statementMd: prob.description ? turndownService.turndown(prob.description) : prev.statementMd,
              tags: prob.company_list ? prob.company_list.map((c: any) => c.name) : prev.tags
            }));
          }
        }
      } else if (url.includes('codeforces.com')) {
        const cfMatch = url.match(/(?:contest\/|problemset\/problem\/)(\d+)\/([A-Z0-9]+)/i);
        if (cfMatch) {
          const contestId = parseInt(cfMatch[1]);
          const index = cfMatch[2].toUpperCase();
          const res = await fetch(`https://codeforces.com/api/contest.standings?contestId=${contestId}`);
          const data = await res.json();
          if (data.status === 'OK' && data.result?.problems) {
            const problem = data.result.problems.find((p: any) => p.index === index);
            if (problem) {
              let difficulty = 'MEDIUM';
              if (problem.rating) {
                if (problem.rating < 1200) difficulty = 'EASY';
                else if (problem.rating >= 1600) difficulty = 'HARD';
              }
              const tags = [...(problem.tags || []), 'Codeforces'];
              setProblem((prev: any) => ({
                ...prev,
                title: problem.name || prev.title,
                difficulty,
                statementMd: prev.statementMd || `Please read the full problem statement here: [${problem.name}](${url})`,
                tags: Array.from(new Set([...(prev.tags || []), ...tags]))
              }));
            }
          }
        }
      } else {
        const { data } = await api.get('/student/scrape?url=' + encodeURIComponent(url));
        const html = data.contents;
        let title = '';
        const tMatch = html.match(/<title>(.*?)<\/title>/);
        if (tMatch) title = tMatch[1].replace(' - LeetCode', '').replace(' | CodeChef', '').replace('CSES - ', '').replace(' - CSES', '').trim();
        if (title.includes('Just a moment') || title.includes('Attention Required')) title = '';
        
        setProblem((prev: any) => ({
          ...prev,
          title: title || prev.title,
        }));
      }
    } catch (err) {
      console.error('Failed to scrape URL:', err);
    } finally {
      setIsScraping(false);
    }
  };

  const handleAddCase = () => {
    setProblem({
      ...problem,
      testcases: [...(problem.testcases || []), { input: '', output: '', isSample: false }]
    });
  };

  const handleRemoveCase = (index: number) => {
    const newCases = [...problem.testcases];
    newCases.splice(index, 1);
    setProblem({ ...problem, testcases: newCases });
  };

  const handleTestCaseChange = (index: number, field: string, value: any) => {
    const newCases = [...problem.testcases];
    newCases[index] = { ...newCases[index], [field]: value };
    setProblem({ ...problem, testcases: newCases });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const zip = new JSZip();
      const loadedZip = await zip.loadAsync(file);
      const extractedCases: any[] = [];
      const inFiles: Record<string, string> = {};
      const outFiles: Record<string, string> = {};

      for (const [relativePath, zipEntryRaw] of Object.entries(loadedZip.files)) {
        const zipEntry = zipEntryRaw as any;
        if (zipEntry.dir) continue;
        const content = await zipEntry.async('string');
        
        const name = relativePath.split('/').pop() || relativePath;
        if (relativePath.includes('in/') || name.endsWith('.in')) {
          inFiles[name.replace('.in', '').replace('.txt', '')] = content;
        } else if (relativePath.includes('out/') || relativePath.includes('ans/') || name.endsWith('.out')) {
          outFiles[name.replace('.out', '').replace('.txt', '').replace('ans', 'in')] = content;
        }
      }

      for (const key of Object.keys(inFiles)) {
        let outKey = key;
        if (outFiles[key]) outKey = key;
        else if (outFiles[key.replace('in', 'out')]) outKey = key.replace('in', 'out');
        else if (outFiles[key.replace('in', 'ans')]) outKey = key.replace('in', 'ans');

        if (outFiles[outKey]) {
          extractedCases.push({
            input: inFiles[key].trim(),
            output: outFiles[outKey].trim(),
            isSample: false
          });
        }
      }

      if (extractedCases.length === 0) {
        toast.error('Could not find matching input/output files in the ZIP. Ensure they are named properly (e.g. 1.in and 1.out).');
        return;
      }

      setProblem({
        ...problem,
        testcases: [...(problem.testcases || []), ...extractedCases]
      });
      toast.success(`Successfully extracted ${extractedCases.length} testcases from ZIP!`);
    } catch (err) {
      console.error(err);
      toast.error('Error parsing ZIP file.');
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background w-full">
      <header className="shrink-0 p-4 bg-surface-container-low  border-b border-outline-variant flex items-center justify-between z-10 shadow-sm">
        <div className="flex items-center gap-4">
          <Link to="/admin/problems" className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-variant rounded-full transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <input
            type="text"
            value={problem.title}
            onChange={(e) => setProblem({...problem, title: e.target.value})}
            placeholder="Problem Title"
            className="font-headline-sm font-extrabold text-on-surface bg-transparent border-none outline-none focus:ring-0 placeholder:text-outline-variant transition-all w-96"
          />
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => toast('Preview mode is coming soon!', { icon: '🚧' })}
            className="px-5 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-xl font-label-caps flex items-center gap-2 hover:bg-surface-container-highest transition-colors shadow-sm"
          >
            <Play size={18} className="text-tertiary" /> Preview
          </button>
          <button 
            onClick={handleSave}
            disabled={saving}
            className={`px-5 py-2.5 text-on-primary rounded-xl font-label-caps flex items-center gap-2 transition-all shadow-md ${saving ? 'bg-primary-container cursor-not-allowed' : 'bg-primary hover:bg-primary-container hover:shadow-lg hover:-translate-y-0.5'}`}
          >
            <Save size={18} className={saving ? "animate-pulse" : ""} /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left pane: Description Editor */}
        <div className="w-1/2 border-r border-outline-variant flex flex-col bg-surface-container-lowest  relative z-0">
          <div className="p-4 border-b border-outline-variant bg-surface-container-lowest flex justify-between items-center">
            <span className="font-label-caps text-on-surface-variant">
              <div className="flex items-center gap-2 bg-surface p-1 rounded-xl border border-outline-variant">
                <button 
                  onClick={() => setIsPlatformLink(false)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${!isPlatformLink ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}
                >
                  Manual
                </button>
                <button 
                  onClick={() => setIsPlatformLink(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${isPlatformLink ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}
                >
                  Platform Link
                </button>
              </div>
            </span>
            <select 
              value={problem.difficulty}
              onChange={(e) => setProblem({...problem, difficulty: e.target.value})}
              className="bg-surface-container border border-outline-variant rounded-lg px-3 py-1.5 text-sm font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
            >
              <option value="EASY">EASY</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HARD">HARD</option>
            </select>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin bg-surface-container-lowest">
            {isPlatformLink ? (
              <div className="flex flex-col gap-6">
                <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-5 shadow-sm">
                  <label className="flex items-center gap-2 font-headline-sm font-extrabold text-on-surface mb-3">
                    <LinkIcon size={18} className="text-primary" /> Platform URL
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={problem.url || ''}
                      onChange={(e) => handleUrlChange(e.target.value)}
                      placeholder="https://leetcode.com/problems/..."
                      className="w-full p-4 bg-surface-container text-on-surface border border-outline-variant/50 rounded-xl outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all shadow-inner font-code-sm"
                    />
                    {isScraping && (
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-primary">
                        <Loader2 className="animate-spin" size={20} />
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-on-surface-variant mt-3">
                    Paste the link to automatically fetch title, description, difficulty, and companies.
                  </p>
                </div>
                
                <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-5 shadow-sm">
                  <label className="flex items-center gap-2 font-headline-sm font-bold text-on-surface mb-3">
                    <FileText size={16} className="text-primary" /> Companies (Tags)
                  </label>
                  <input
                    type="text"
                    value={problem.tags?.join(', ') || ''}
                    onChange={(e) => setProblem({...problem, tags: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean)})}
                    placeholder="e.g. Google, Amazon, Codeforces"
                    className="w-full p-3 bg-surface-container text-on-surface border border-outline-variant/50 rounded-xl outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all shadow-inner font-code-sm"
                  />
                  <p className="text-xs text-on-surface-variant mt-2">Comma separated. Extracted automatically if available.</p>
                </div>

                <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-5 shadow-sm">
                  <label className="flex items-center gap-2 font-headline-sm font-extrabold text-on-surface mb-3">
                    <FileText size={18} className="text-primary" /> Fetched Description
                  </label>
                  <textarea
                    value={problem.statementMd || ''}
                    onChange={(e) => setProblem({...problem, statementMd: e.target.value})}
                    placeholder="Problem statement will appear here..."
                    className="w-full min-h-[400px] p-4 bg-surface-container text-on-surface border border-outline-variant/50 rounded-xl outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-y shadow-inner font-code-sm"
                  />
                  <p className="text-xs text-on-surface-variant mt-2">You can modify this markdown if it was not fetched perfectly.</p>
                </div>
              </div>
            ) : (
              <>
                <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-5 shadow-sm">
                  <label className="flex items-center gap-2 font-headline-sm font-extrabold text-on-surface mb-3">
                    <FileText size={18} className="text-primary" /> Description
                  </label>
                  <textarea
                    value={problem.statementMd || ''}
                    onChange={(e) => setProblem({...problem, statementMd: e.target.value})}
                    placeholder="Write the problem statement here..."
                    className="w-full min-h-[250px] p-4 bg-surface-container text-on-surface border border-outline-variant/50 rounded-xl outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-y shadow-inner font-code-sm"
                  />
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-5 shadow-sm">
                    <label className="flex items-center gap-2 font-headline-sm font-bold text-on-surface mb-3">
                      <Code size={16} className="text-secondary" /> Input Format
                    </label>
                    <textarea
                      value={problem.inputFormat || ''}
                      onChange={(e) => setProblem({...problem, inputFormat: e.target.value})}
                      placeholder="The first line contains an integer T..."
                      className="w-full min-h-[120px] p-4 bg-surface-container text-on-surface border border-outline-variant/50 rounded-xl outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-y shadow-inner font-code-sm"
                    />
                  </div>

                  <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-5 shadow-sm">
                    <label className="flex items-center gap-2 font-headline-sm font-bold text-on-surface mb-3">
                      <Code size={16} className="text-secondary" /> Output Format
                    </label>
                    <textarea
                      value={problem.outputFormat || ''}
                      onChange={(e) => setProblem({...problem, outputFormat: e.target.value})}
                      placeholder="For each test case, output..."
                      className="w-full min-h-[120px] p-4 bg-surface-container text-on-surface border border-outline-variant/50 rounded-xl outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-y shadow-inner font-code-sm"
                    />
                  </div>
                </div>

                <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-5 shadow-sm">
                  <label className="flex items-center gap-2 font-headline-sm font-bold text-on-surface mb-3">
                    <FileSignature size={16} className="text-tertiary" /> Constraints
                  </label>
                  <textarea
                    value={problem.constraints || ''}
                    onChange={(e) => setProblem({...problem, constraints: e.target.value})}
                    placeholder="1 <= N <= 10^5"
                    className="w-full min-h-[100px] p-4 bg-surface-container text-on-surface border border-outline-variant/50 rounded-xl outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-y shadow-inner font-code-sm"
                  />
                </div>

                <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-5 shadow-sm">
                  <label className="flex items-center gap-2 font-headline-sm font-bold text-on-surface mb-3">
                    <List size={16} className="text-[#ff9900]" /> Explanation
                  </label>
                  <textarea
                    value={problem.explanation || ''}
                    onChange={(e) => setProblem({...problem, explanation: e.target.value})}
                    placeholder="Explain the sample input and output..."
                    className="w-full min-h-[120px] p-4 bg-surface-container text-on-surface border border-outline-variant/50 rounded-xl outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-y shadow-inner font-code-sm"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right pane: Testcases & Constraints */}
        {!isPlatformLink && (
          <div className="w-1/2 flex flex-col bg-surface-container-lowest  overflow-y-auto p-6 scrollbar-thin">
            <h2 className="font-headline-sm font-extrabold text-on-surface mb-6 flex items-center gap-2">
              <Terminal size={20} className="text-tertiary" /> Testcase Manager
            </h2>
            
            <div className="relative border-2 border-dashed border-outline-variant rounded-2xl p-8 flex flex-col items-center justify-center text-center hover:bg-surface-variant hover:border-primary transition-all cursor-pointer mb-8 group bg-surface-container-low ">
              <input 
                type="file" 
                accept=".zip" 
                onChange={handleFileUpload} 
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <Upload size={36} className="text-on-surface-variant mb-4 group-hover:text-primary transition-colors group-hover:scale-110 duration-300" />
              <h3 className="font-body-lg font-bold text-on-surface mb-2">Upload ZIP Archive</h3>
              <p className="font-body-sm text-on-surface-variant max-w-sm">
                Upload standard format testcases (in/, out/ directories) to automatically generate I/O pairs.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center bg-surface-container-low p-4 rounded-2xl border border-outline-variant shadow-sm ">
                <h3 className="font-label-caps font-bold text-on-surface">Manual Testcases</h3>
                <div className="flex items-center gap-2">

                  <button onClick={handleAddCase} className="bg-surface-container-highest text-on-surface font-bold hover:text-primary hover:border-primary transition-colors flex items-center gap-1 px-4 py-2 rounded-xl border border-outline-variant shadow-sm">
                    <Plus size={16} /> Add Case
                  </button>
                </div>
              </div>
              
              {problem?.testcases?.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((tc: any, index: number) => {
                const idx = (currentPage - 1) * itemsPerPage + index;
                return (
                <div key={idx} className="border border-outline-variant rounded-2xl bg-surface-container-low relative group shadow-sm hover:border-primary/50 hover:shadow-md transition-all overflow-hidden flex flex-col">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant bg-surface-container/50">
                    <div className="flex items-center gap-3">
                      <span className="font-label-caps font-bold text-on-surface">Testcase {idx + 1}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${tc.isSample ? 'bg-[#4ade80]/20 text-[#4ade80]' : 'bg-surface-variant text-on-surface-variant'}`}>
                        {tc.isSample ? 'SAMPLE' : 'HIDDEN'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5 font-label-caps font-semibold text-[10px] text-on-surface-variant cursor-pointer hover:text-on-surface transition-colors">
                        <input 
                          type="checkbox" 
                          checked={!tc.isSample}
                          onChange={(e) => handleTestCaseChange(idx, 'isSample', !e.target.checked)}
                          className="rounded border-outline-variant text-primary focus:ring-primary bg-surface-container cursor-pointer w-3 h-3" 
                        />
                        HIDDEN
                      </label>
                      <button 
                        onClick={() => handleRemoveCase(idx)}
                        className="text-on-surface-variant hover:text-error hover:bg-error/10 p-1.5 rounded-lg transition-colors"
                        title="Remove Testcase"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-px bg-outline-variant/30">
                    <div className="bg-surface-container-low p-4 flex flex-col gap-2">
                      <label className="font-label-caps font-bold text-[10px] text-on-surface-variant flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-secondary"></div> Input
                      </label>
                      <textarea 
                        value={tc.input}
                        onChange={(e) => handleTestCaseChange(idx, 'input', e.target.value)}
                        placeholder="e.g. 5\n1 2 3 4 5"
                        className="w-full flex-1 min-h-[100px] bg-surface-container-lowest border border-outline-variant/50 rounded-xl p-3 font-code-sm text-on-surface outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-y shadow-inner" 
                      />
                    </div>
                    <div className="bg-surface-container-low p-4 flex flex-col gap-2">
                      <label className="font-label-caps font-bold text-[10px] text-on-surface-variant flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#ff9900]"></div> Expected Output
                      </label>
                      <textarea 
                        value={tc.output}
                        onChange={(e) => handleTestCaseChange(idx, 'output', e.target.value)}
                        placeholder="e.g. 15"
                        className="w-full flex-1 min-h-[100px] bg-surface-container-lowest border border-outline-variant/50 rounded-xl p-3 font-code-sm text-on-surface outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-y shadow-inner" 
                      />
                    </div>
                  </div>
                </div>
              )})}
              
              {(problem?.testcases?.length || 0) > itemsPerPage && (
                <div className="flex justify-between items-center bg-surface-container-low p-3 rounded-xl border border-outline-variant mt-4">
                  <button 
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(currentPage - 1)}
                    className="px-3 py-1 bg-surface-container-highest rounded-lg font-bold text-xs text-on-surface disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="font-body-sm font-bold text-on-surface-variant">
                    Page {currentPage} of {Math.ceil((problem?.testcases?.length || 0) / itemsPerPage)}
                  </span>
                  <button 
                    disabled={currentPage === Math.ceil((problem?.testcases?.length || 0) / itemsPerPage)}
                    onClick={() => setCurrentPage(currentPage + 1)}
                    className="px-3 py-1 bg-surface-container-highest rounded-lg font-bold text-xs text-on-surface disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              )}

            </div>
          </div>
        )}
      </div>
    </div>
  );
}

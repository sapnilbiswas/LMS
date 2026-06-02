import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/axios';
import { ArrowLeft, Save, Play, Upload, Trash2, Terminal, Plus } from 'lucide-react';
import { Loader } from '../../components/ui/Loader';
import JSZip from 'jszip';
import toast from 'react-hot-toast';

const AVAILABLE_TOPICS = [
  'Array', 'String', 'Hash Table', 'Math', 'Dynamic Programming', 
  'Sorting', 'Greedy', 'Database', 'Tree', 'Binary Search', 'Matrix', 'Two Pointers'
];

export function ProblemEditor() {
  const { id } = useParams();
  const [problem, setProblem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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
        testcases: []
      });
      setLoading(false);
    } else {
      fetchProblem();
    }
  }, [id]);

  const fetchProblem = async () => {
    try {
      const { data } = await api.get(`/admin/problems/${id}`);
      setProblem(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      let problemId = id;
      if (id === 'new') {
        const { data } = await api.post('/admin/problems', problem);
        problemId = data.id;
      } else {
        await api.patch(`/admin/problems/${id}`, problem);
      }

      if (problem.testcases && problem.testcases.length > 0) {
        await api.post(`/admin/problems/${problemId}/testcases`, { cases: problem.testcases });
      }

      toast.success('Problem and testcases saved successfully');
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.error?.message || 'Failed to save problem');
    } finally {
      setSaving(false);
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
          <div className="p-5 border-b border-outline-variant bg-surface-container-low  flex flex-col gap-5">
            <div className="flex justify-between items-center">
              <span className="font-label-caps text-on-surface-variant">Problem Configuration</span>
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
            
            <div className="flex flex-col gap-2">
              <span className="font-label-caps text-on-surface-variant text-[10px]">Topics</span>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_TOPICS.map(topic => {
                  const isSelected = problem.tags?.includes(topic);
                  return (
                    <button
                      key={topic}
                      onClick={() => {
                        const newTags = isSelected 
                          ? problem.tags.filter((t: string) => t !== topic)
                          : [...(problem.tags || []), topic];
                        setProblem({ ...problem, tags: newTags });
                      }}
                      className={`px-3 py-1 rounded-full text-[10px] font-semibold transition-colors ${
                        isSelected 
                          ? 'bg-primary text-on-primary' 
                          : 'bg-surface-variant text-on-surface-variant hover:bg-surface-container-highest'
                      }`}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-thin">
            <div>
              <label className="block font-headline-sm font-extrabold text-on-surface mb-3">Description</label>
              <textarea
                value={problem.statementMd || ''}
                onChange={(e) => setProblem({...problem, statementMd: e.target.value})}
                placeholder="Write the problem statement here..."
                className="w-full h-48 p-5 bg-surface-container-low text-on-surface border border-outline-variant rounded-2xl outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-y shadow-inner font-code-sm"
              />
            </div>

            <div>
              <label className="block font-headline-sm font-bold text-on-surface mb-2">Input Format</label>
              <textarea
                value={problem.inputFormat || ''}
                onChange={(e) => setProblem({...problem, inputFormat: e.target.value})}
                placeholder="The first line contains an integer T..."
                className="w-full h-24 p-4 bg-surface-container-lowest text-on-surface border border-outline-variant rounded-xl outline-none focus:border-primary resize-y"
              />
            </div>

            <div>
              <label className="block font-headline-sm font-bold text-on-surface mb-2">Output Format</label>
              <textarea
                value={problem.outputFormat || ''}
                onChange={(e) => setProblem({...problem, outputFormat: e.target.value})}
                placeholder="For each test case, output..."
                className="w-full h-24 p-4 bg-surface-container-lowest text-on-surface border border-outline-variant rounded-xl outline-none focus:border-primary resize-y"
              />
            </div>

            <div>
              <label className="block font-headline-sm font-bold text-on-surface mb-2">Constraints</label>
              <textarea
                value={problem.constraints || ''}
                onChange={(e) => setProblem({...problem, constraints: e.target.value})}
                placeholder="1 <= N <= 10^5"
                className="w-full h-20 p-4 bg-surface-container-lowest text-on-surface border border-outline-variant rounded-xl outline-none focus:border-primary resize-y"
              />
            </div>

            <div>
              <label className="block font-headline-sm font-bold text-on-surface mb-2">Explanation</label>
              <textarea
                value={problem.explanation || ''}
                onChange={(e) => setProblem({...problem, explanation: e.target.value})}
                placeholder="Explain the sample input and output..."
                className="w-full h-32 p-4 bg-surface-container-lowest text-on-surface border border-outline-variant rounded-xl outline-none focus:border-primary resize-y"
              />
            </div>
          </div>
        </div>

        {/* Right pane: Testcases & Constraints */}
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
              <button onClick={handleAddCase} className="bg-surface-container-highest text-on-surface font-bold hover:text-primary hover:border-primary transition-colors flex items-center gap-1 px-4 py-2 rounded-xl border border-outline-variant shadow-sm">
                <Plus size={16} /> Add Case
              </button>
            </div>
            
            {problem?.testcases?.map((tc: any, idx: number) => (
              <div key={idx} className="border border-outline-variant rounded-2xl p-5 bg-surface-container-low  relative group shadow-sm hover:border-outline-variant transition-colors">
                <button 
                  onClick={() => handleRemoveCase(idx)}
                  className="absolute top-3 right-3 p-1.5 text-on-surface-variant hover:text-error hover:bg-error/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 size={16} />
                </button>
                <div className="grid grid-cols-2 gap-5 mt-2">
                  <div>
                    <label className="block font-label-caps font-bold text-[10px] text-on-surface-variant mb-2">Standard Input</label>
                    <textarea 
                      value={tc.input}
                      onChange={(e) => handleTestCaseChange(idx, 'input', e.target.value)}
                      className="w-full h-32 bg-surface-container-lowest border border-outline-variant rounded-xl p-3 font-code-sm text-on-surface outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-none shadow-inner" 
                    />
                  </div>
                  <div>
                    <label className="block font-label-caps font-bold text-[10px] text-on-surface-variant mb-2">Expected Output</label>
                    <textarea 
                      value={tc.output}
                      onChange={(e) => handleTestCaseChange(idx, 'output', e.target.value)}
                      className="w-full h-32 bg-surface-container-lowest border border-outline-variant rounded-xl p-3 font-code-sm text-on-surface outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-none shadow-inner" 
                    />
                  </div>
                </div>
                <div className="mt-3 flex justify-end">
                  <label className="flex items-center gap-2 font-body-sm text-on-surface-variant cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={!tc.isSample}
                      onChange={(e) => handleTestCaseChange(idx, 'isSample', !e.target.checked)}
                      className="rounded border-outline-variant text-primary focus:ring-primary bg-surface-container cursor-pointer" 
                    />
                    Is Hidden Case
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

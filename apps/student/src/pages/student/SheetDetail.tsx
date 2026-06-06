import { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronDown, ExternalLink, Check, ArrowLeft, Loader2, Link as LinkIcon, Plus } from 'lucide-react';
import { DSA_SHEETS } from '../../data/dsaSheets';
import { useSheetProgress } from '../../utils/sheetProgress';
import { useLeetCodeSolvedSlugs } from '../../hooks/useLeetCodeSolvedSlugs';

// --- Progress Ring SVG ---
function ProgressRing({ solved, total }: { solved: number; total: number }) {
  const percent = total > 0 ? solved / total : 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - percent * circumference;

  return (
    <svg width="140" height="140" viewBox="0 0 140 140">
      <circle cx="70" cy="70" r={radius} fill="none" stroke="currentColor" strokeWidth="12" className="text-surface-container-high" />
      <circle
        cx="70" cy="70" r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="12"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className="text-primary transition-all duration-700"
        transform="rotate(-90 70 70)"
      />
      <text x="70" y="64" textAnchor="middle" className="fill-current text-on-surface" fontSize="22" fontWeight="bold">{solved}</text>
      <text x="70" y="82" textAnchor="middle" className="fill-current text-on-surface-variant" fontSize="12">/ {total}</text>
    </svg>
  );
}

// --- Custom Sheet Setup ---
function CustomSheetSetup({ sheetId, onProblemsAdded }: { sheetId: string, onProblemsAdded: (p: any[]) => void }) {
  const [form, setForm] = useState({ title: '', url: '', difficulty: 'Medium', rating: '' });

  const handleAdd = () => {
    const newProblem = {
      id: Date.now(),
      title: form.title,
      codeforcesUrl: form.url,
      difficulty: form.difficulty,
      rating: form.rating,
      topic: 'Custom',
    };
    onProblemsAdded([newProblem]);
    setForm({ title: '', url: '', difficulty: 'Medium', rating: '' });
  };

  const handleBulkImport = (text: string) => {
    const lines = text.trim().split('\\n');
    const parsed = lines.map((line, i) => {
      const parts = line.split('|').map(s => s.trim());
      return {
        id: Date.now() + i,
        title: parts[0] || `Problem ${i + 1}`,
        codeforcesUrl: parts[1] || '',
        difficulty: parseInt(parts[2] || '1200') >= 1800 ? 'Hard' : parseInt(parts[2] || '1200') >= 1400 ? 'Medium' : 'Easy',
        rating: parts[2] || '',
        topic: parts[3] || 'Custom',
      };
    });
    onProblemsAdded(parsed);
  };

  return (
    <div className="bg-surface border border-outline-variant rounded-2xl p-6 mb-6 shadow-xl">
      <h3 className="font-bold text-on-surface mb-1">Set Up Your Custom Sheet</h3>
      <p className="text-on-surface-variant text-sm mb-5">Add problems one by one, or paste a bulk list.</p>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <input placeholder="Problem title" value={form.title} onChange={e => setForm({...form, title: e.target.value})}
          className="col-span-2 px-3 py-2 bg-surface-container border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:ring-1 focus:ring-primary outline-none" />
        <input placeholder="Codeforces URL" value={form.url} onChange={e => setForm({...form, url: e.target.value})}
          className="px-3 py-2 bg-surface-container border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:ring-1 focus:ring-primary outline-none" />
        <input placeholder="Rating (e.g. 1400)" value={form.rating} onChange={e => setForm({...form, rating: e.target.value})}
          className="px-3 py-2 bg-surface-container border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:ring-1 focus:ring-primary outline-none" />
      </div>
      <button onClick={handleAdd} disabled={!form.title}
        className="px-4 py-2 bg-primary text-on-primary text-sm font-bold rounded-lg hover:opacity-90 disabled:opacity-50 mb-5 flex items-center gap-2">
        <Plus size={16} /> Add Problem
      </button>

      <div>
        <p className="text-xs text-on-surface-variant mb-2">Or bulk import (one per line: <code className="text-primary bg-primary/10 px-1 rounded">Title | CF URL | Rating | Topic</code>)</p>
        <textarea
          placeholder={"Two Sum | https://codeforces.com/... | 1200 | Arrays\\nMerge Sort | https://codeforces.com/... | 1600 | Sorting"}
          className="w-full h-28 px-3 py-2 bg-surface-container border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:ring-1 focus:ring-primary outline-none resize-none font-mono"
          onBlur={e => { if (e.target.value) { handleBulkImport(e.target.value); e.target.value = ''; } }}
        />
      </div>
    </div>
  );
}

// --- Helper to get company logo ---
const getCompanyLogo = (company: string) => {
  const domains: Record<string, string> = {
    'Meta': 'meta.com',
    'Amazon': 'amazon.com',
    'Google': 'google.com',
    'Apple': 'apple.com',
    'Microsoft': 'microsoft.com',
    'Adobe': 'adobe.com',
    'Netflix': 'netflix.com'
  };
  const domain = domains[company];
  return domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128` : null;
};

// --- Topic Group ---
function TopicGroup({ topic, problems, sheetId, solvedMap, toggle, leetCodeSlugs }: any) {
  const [isOpen, setIsOpen] = useState(true);

  const totalInTopic = problems.length;
  const solvedInTopic = problems.filter((p: any) => 
    solvedMap[String(p.id)] || (p.leetcodeSlug && leetCodeSlugs.includes(p.leetcodeSlug))
  ).length;
  
  const topicPercent = totalInTopic > 0 ? (solvedInTopic / totalInTopic) * 100 : 0;

  return (
    <div className="bg-[#1a1a1a] border border-[#3e3e3e] rounded-xl overflow-hidden mb-3">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-[#282828] hover:bg-[#333333] transition-colors"
      >
        <div className="flex items-center gap-3">
          <ChevronDown className={`text-gray-400 transition-transform ${isOpen ? '' : '-rotate-90'}`} size={18} />
          <span className="font-bold text-white">{topic}</span>
          <span className="text-xs text-gray-400 bg-[#1a1a1a] px-2 py-0.5 rounded-full border border-[#3e3e3e]">
            {solvedInTopic}/{totalInTopic}
          </span>
        </div>
        <div className="w-24 h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${topicPercent}%` }} />
        </div>
      </button>

      {isOpen && (
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-[#3e3e3e] bg-[#1a1a1a]">
                <th className="py-3 px-4 font-bold text-gray-400 text-xs w-16 text-center">Status</th>
                <th className="py-3 px-4 font-bold text-gray-400 text-xs">Problem</th>
                <th className="py-3 px-4 font-bold text-gray-400 text-xs w-28">Difficulty</th>
                <th className="py-3 px-4 font-bold text-gray-400 text-xs w-32">Companies</th>
                <th className="py-3 px-4 font-bold text-gray-400 text-xs w-24 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {problems.map((problem: any) => {
                const isAutoSolved = problem.leetcodeSlug && leetCodeSlugs.includes(problem.leetcodeSlug);
                const isManuallySolved = solvedMap[String(problem.id)];
                const isSolved = isAutoSolved || isManuallySolved;

                return (
                  <tr key={problem.id} className={`border-b border-[#3e3e3e]/50 hover:bg-[#282828] transition-colors ${isSolved ? 'opacity-70' : ''}`}>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => { if (!isAutoSolved) toggle(problem.id); }}
                        disabled={isAutoSolved}
                        className={`w-5 h-5 mx-auto rounded-full border-2 flex items-center justify-center transition-all ${
                          isAutoSolved ? 'bg-[#ffa116]/20 border-[#ffa116]' :
                          isSolved ? 'bg-green-500 border-green-500' : 'border-gray-500 hover:border-gray-300 cursor-pointer'
                        }`}
                      >
                        {isAutoSolved ? <Check size={12} className="text-[#ffa116]" /> :
                        isSolved ? <Check size={12} className="text-white" /> : null}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-medium">
                      <span className={`text-[15px] ${isSolved ? 'line-through text-gray-500' : 'text-[#a855f7]'}`}>
                        {problem.title}
                        {isAutoSolved && <span className="ml-2 text-[10px] bg-[#ffa116]/10 text-[#ffa116] border border-[#ffa116]/30 px-1.5 py-0.5 rounded font-bold">LC</span>}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                        problem.difficulty === 'Easy' ? 'bg-green-500/20 text-green-400' :
                        problem.difficulty === 'Medium' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-red-500/20 text-red-400'
                      }`}>
                        {problem.difficulty}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center -space-x-2">
                        {(problem.companies || []).slice(0, 4).map((c: string, idx: number) => {
                          const logoUrl = getCompanyLogo(c);
                          return logoUrl ? (
                            <img key={idx} src={logoUrl} alt={c} title={c} className="w-6 h-6 rounded-full border border-[#282828] bg-white object-contain p-0.5" />
                          ) : (
                            <div key={idx} title={c} className="w-6 h-6 rounded-full border border-[#282828] bg-gray-600 flex items-center justify-center text-[8px] font-bold text-white uppercase">{c.slice(0,2)}</div>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {problem.leetcodeUrl && (
                        <a href={problem.leetcodeUrl} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-white font-semibold transition-colors bg-[#3e3e3e] hover:bg-[#4e4e4e] px-2 py-1 rounded">
                          Solve <ExternalLink size={12} />
                        </a>
                      )}
                      {problem.codeforcesUrl && (
                        <a href={problem.codeforcesUrl} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-red-400 font-semibold transition-colors bg-[#3e3e3e] hover:bg-[#4e4e4e] px-2 py-1 rounded">
                          Solve <ExternalLink size={12} />
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// --- Main Page ---
export function SheetDetail() {
  const { sheetId } = useParams();
  const baseSheet = DSA_SHEETS.find(s => s.id === sheetId);
  const { solvedMap, toggle } = useSheetProgress(sheetId || '');
  
  // Custom Sheet Storage
  const [customProblems, setCustomProblems] = useState<any[]>(() => {
    if (baseSheet?.isCustom) {
      try {
        return JSON.parse(localStorage.getItem(`academy_sheet_${sheetId}_problems`) || '[]');
      } catch { return []; }
    }
    return [];
  });

  const handleProblemsAdded = (newProbs: any[]) => {
    const updated = [...customProblems, ...newProbs];
    setCustomProblems(updated);
    localStorage.setItem(`academy_sheet_${sheetId}_problems`, JSON.stringify(updated));
  };

  const isLeetCodeSheet = sheetId === 'blind75';
  const { solvedSlugs, isLoading: lcLoading, isConnected: lcConnected, profileLoading } = useLeetCodeSolvedSlugs();

  if (!baseSheet) {
    return <div className="p-8 text-on-surface">Sheet not found</div>;
  }

  const allProblems = baseSheet.isCustom ? customProblems : baseSheet.problems;
  const total = baseSheet.totalProblems || allProblems.length;

  // Calculate actual solved stats combining manual + LeetCode auto-sync
  const combinedSolved = useMemo(() => {
    let easy = 0, medium = 0, hard = 0, totalSolved = 0, autoCount = 0, manualCount = 0;
    
    allProblems.forEach(p => {
      const auto = isLeetCodeSheet && p.leetcodeSlug && solvedSlugs.includes(p.leetcodeSlug);
      const manual = solvedMap[String(p.id)];
      if (auto || manual) {
        totalSolved++;
        if (auto) autoCount++;
        else manualCount++;
        if (p.difficulty === 'Easy') easy++;
        if (p.difficulty === 'Medium') medium++;
        if (p.difficulty === 'Hard') hard++;
      }
    });
    return { easy, medium, hard, total: totalSolved, autoCount, manualCount };
  }, [allProblems, solvedMap, solvedSlugs, isLeetCodeSheet]);

  const topics = Array.from(new Set(allProblems.map(p => p.topic)));

  return (
    <div className="flex-1 h-full flex flex-col overflow-y-auto bg-background p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <Link to="/app/practice" className="inline-flex items-center gap-2 text-on-surface-variant hover:text-on-surface mb-6 font-body-sm transition-colors">
          <ArrowLeft size={16} /> Back to Practice
        </Link>

        {isLeetCodeSheet && !profileLoading && !lcConnected && (
          <div className="mb-6 bg-surface border border-outline-variant rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#ffa116]/10 text-[#ffa116] rounded-lg"><LinkIcon size={20} /></div>
              <div>
                <h4 className="font-bold text-on-surface text-sm">Connect your LeetCode account</h4>
                <p className="text-xs text-on-surface-variant">Auto-sync your accepted submissions directly into this sheet.</p>
              </div>
            </div>
            <Link to="/app/profile/leetcode" className="px-4 py-2 bg-[#ffa116] text-black font-bold text-sm rounded-lg hover:bg-[#ffa116]/90 transition-colors">Connect</Link>
          </div>
        )}

        <div className="flex items-center gap-4 mb-8">
          <span className="text-5xl">{baseSheet.icon}</span>
          <div>
            <h1 className="font-headline-lg font-bold text-on-surface flex items-center gap-3">
              {baseSheet.title}
              {lcLoading && isLeetCodeSheet && <span className="flex items-center gap-1.5 text-xs font-medium text-[#ffa116] bg-[#ffa116]/10 px-2 py-1 rounded-full"><Loader2 size={12} className="animate-spin" /> Syncing LC...</span>}
            </h1>
            <p className="text-on-surface-variant font-body-sm mt-1">{baseSheet.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <div className="flex-1 w-full">
            {baseSheet.isCustom && <CustomSheetSetup sheetId={baseSheet.id} onProblemsAdded={handleProblemsAdded} />}
            
            {topics.map(topic => (
              <TopicGroup 
                key={topic} 
                topic={topic} 
                problems={allProblems.filter(p => p.topic === topic)}
                sheetId={baseSheet.id}
                solvedMap={solvedMap}
                toggle={toggle}
                leetCodeSlugs={isLeetCodeSheet ? solvedSlugs : []}
              />
            ))}

            {allProblems.length === 0 && !baseSheet.isCustom && (
              <div className="text-center p-12 bg-surface border border-outline-variant rounded-xl text-on-surface-variant">
                Problems coming soon for this roadmap.
              </div>
            )}
          </div>

          <aside className="w-full lg:w-80 shrink-0 sticky top-6 flex flex-col gap-4">
            <div className="bg-surface border border-outline-variant rounded-2xl p-6 shadow-xl">
              <h3 className="font-bold text-on-surface mb-6">Your Progress</h3>
              <div className="flex justify-center mb-6">
                <ProgressRing solved={combinedSolved.total} total={total} />
              </div>
              <div className="grid grid-cols-3 gap-3 text-center mb-4">
                <div className="bg-surface-container-low p-2 rounded-xl border border-outline-variant/50">
                  <div className="text-green-400 font-bold text-xl">{combinedSolved.easy}</div>
                  <div className="text-on-surface-variant text-[10px] uppercase tracking-wider font-bold mt-1">Easy</div>
                </div>
                <div className="bg-surface-container-low p-2 rounded-xl border border-outline-variant/50">
                  <div className="text-yellow-400 font-bold text-xl">{combinedSolved.medium}</div>
                  <div className="text-on-surface-variant text-[10px] uppercase tracking-wider font-bold mt-1">Medium</div>
                </div>
                <div className="bg-surface-container-low p-2 rounded-xl border border-outline-variant/50">
                  <div className="text-red-400 font-bold text-xl">{combinedSolved.hard}</div>
                  <div className="text-on-surface-variant text-[10px] uppercase tracking-wider font-bold mt-1">Hard</div>
                </div>
              </div>

              {isLeetCodeSheet && (combinedSolved.autoCount > 0 || combinedSolved.manualCount > 0) && (
                <div className="mt-4 pt-4 border-t border-outline-variant/50 text-xs text-on-surface-variant flex justify-between">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#ffa116]"></span> Auto-Synced: <b>{combinedSolved.autoCount}</b></span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-primary"></span> Manual: <b>{combinedSolved.manualCount}</b></span>
                </div>
              )}
            </div>

            <div className="bg-surface border border-outline-variant rounded-2xl p-6 shadow-xl">
              <h3 className="font-bold text-on-surface mb-4">Topics Breakdown</h3>
              <div className="flex flex-col gap-3">
                {topics.map(topic => {
                  const pList = allProblems.filter(p => p.topic === topic);
                  const tTotal = pList.length;
                  const tSolved = pList.filter(p => solvedMap[String(p.id)] || (isLeetCodeSheet && p.leetcodeSlug && solvedSlugs.includes(p.leetcodeSlug))).length;
                  const tPercent = tTotal > 0 ? (tSolved / tTotal) * 100 : 0;
                  return (
                    <div key={topic} className="flex items-center gap-3 text-sm">
                      <div className="flex-1 h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${tPercent}%` }} />
                      </div>
                      <span className="text-on-surface-variant text-xs w-10 text-right tabular-nums">{tSolved}/{tTotal}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

import { useState, useMemo, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronDown, ExternalLink, Check, ArrowLeft, Loader2, Link as LinkIcon, Plus, FileText, Sparkles, Database, Code, Search, Trash2, Edit2, Save, X } from 'lucide-react';
import { DSA_SHEETS } from '../../data/dsaSheets';
import { useSheetProgress } from '../../utils/sheetProgress';
import { useCodeforcesSolvedSlugs } from '../../hooks/useCodeforcesSolvedSlugs';

const renderSheetIcon = (icon: string, className: string = "") => {
  if (icon === '⚡' || icon === 'Zap') return <img src="/icons/blind75.png" alt="Lightning" className={`${className} object-contain mix-blend-multiply`} />;
  if (icon === '🚀' || icon === 'Rocket') return <img src="/icons/rocket.png" alt="Rocket" className={`${className} object-contain mix-blend-multiply`} />;
  if (icon === '⚔️' || icon === 'Swords') return <img src="/icons/swords.png" alt="Swords" className={`${className} object-contain mix-blend-multiply`} />;
  return <span className={className}>{icon}</span>;
};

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
  const [form, setForm] = useState({ title: '', url: '', difficulty: 'Medium' });
  const [isScraping, setIsScraping] = useState(false);

  const getCompaniesFromUrl = (url: string) => {
    if (url.includes('leetcode.com')) return ['LeetCode'];
    if (url.includes('codeforces.com')) return ['Codeforces'];
    if (url.includes('atcoder.jp')) return ['AtCoder'];
    if (url.includes('codechef.com')) return ['CodeChef'];
    if (url.includes('cses.fi')) return ['CSES'];
    return [];
  };

  const handleScrape = async () => {
    if (!form.url) return;
    setIsScraping(true);
    try {
      if (form.url.includes('leetcode.com')) {
        const match = form.url.match(/problems\/([^\/]+)/);
        if (match && match[1]) {
          const titleSlug = match[1];
          const res = await fetch(`https://alfa-leetcode-api.onrender.com/select?titleSlug=${titleSlug}`);
          const data = await res.json();
          if (data && data.questionTitle) {
            setForm(f => ({ ...f, title: data.questionTitle, difficulty: data.difficulty || 'Medium' }));
            setIsScraping(false);
            return;
          }
        }
      }

      // Fallback to generic scraper for other sites
      const res = await fetch('https://api.allorigins.win/get?url=' + encodeURIComponent(form.url));
      const data = await res.json();
      const html = data.contents;
      let title = '';
      const cfMatch = html.match(/<div class="title">(.*?)<\/div>/);
      if (form.url.includes('codeforces.com') && cfMatch) {
        title = cfMatch[1].replace(/<[^>]*>?/gm, ''); // Remove inner HTML tags if any
      } else {
        const tMatch = html.match(/<title>(.*?)<\/title>/);
        if (tMatch) {
          title = tMatch[1].replace(' - LeetCode', '').replace(' | CodeChef', '').trim();
        }
      }
      if (title) setForm(f => ({ ...f, title }));
    } catch (e) {
      console.error(e);
    }
    setIsScraping(false);
  };

  const handleAdd = () => {
    const newProblem = {
      id: Date.now(),
      title: form.title,
      url: form.url,
      difficulty: form.difficulty,
      rating: '', 
      topic: 'Custom',
      companies: getCompaniesFromUrl(form.url)
    };
    onProblemsAdded([newProblem]);
    setForm({ title: '', url: '', difficulty: 'Medium' });
  };

  return (
    <div className="bg-surface border border-outline-variant rounded-2xl p-8 mb-8 shadow-xl relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none transition-transform group-hover:scale-110" />
      
      <div className="flex items-center gap-3 mb-6 relative z-10">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
          <Sparkles size={20} />
        </div>
        <div>
          <h3 className="font-headline-sm font-bold text-on-surface">Curate Your Sheet</h3>
          <p className="text-on-surface-variant text-sm">Add problems to build your ultimate problem set.</p>
        </div>
      </div>

      <div className="relative z-10">
        <div className="space-y-4 bg-surface-container-low p-5 rounded-2xl border border-outline-variant/40">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="col-span-1 md:col-span-2">
              <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">Problem Title</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-on-surface-variant">
                  <FileText size={16} />
                </div>
                <input placeholder="e.g. Two Sum" value={form.title} onChange={e => setForm({...form, title: e.target.value})}
                  className="w-full pl-10 pr-3 py-2.5 bg-surface border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:ring-2 focus:ring-primary/50 outline-none transition-all" />
              </div>
            </div>
            <div className="col-span-1 md:col-span-2">
              <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">Problem URL</label>
              <div className="relative flex gap-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-on-surface-variant">
                    <LinkIcon size={16} />
                  </div>
                  <input placeholder="https://leetcode.com/..." value={form.url} onChange={e => setForm({...form, url: e.target.value})}
                    className="w-full pl-10 pr-3 py-2.5 bg-surface border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:ring-2 focus:ring-primary/50 outline-none transition-all" />
                </div>
                <button onClick={handleScrape} disabled={!form.url || isScraping} title="Auto-fill Title from URL"
                  className="px-5 py-2.5 bg-surface-container-high text-primary font-bold rounded-xl hover:bg-primary/10 transition-colors disabled:opacity-50 flex items-center justify-center border border-outline-variant/30 gap-2">
                  {isScraping ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />} Fetch Data
                </button>
              </div>
            </div>
          </div>
          
          <div className="pt-2 flex justify-end items-center justify-between">
            {form.title && form.difficulty && (
              <div className="text-xs flex items-center gap-2 bg-surface border border-outline-variant/50 px-3 py-1.5 rounded-lg">
                <span className="text-on-surface-variant font-medium">Difficulty:</span>
                <span className={`font-bold ${form.difficulty === 'Easy' ? 'text-green-500' : form.difficulty === 'Medium' ? 'text-yellow-500' : 'text-red-500'}`}>{form.difficulty}</span>
              </div>
            )}
            <button onClick={handleAdd} disabled={!form.title}
              className="px-6 py-2.5 bg-primary text-on-primary text-sm font-bold rounded-xl hover:shadow-lg hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:shadow-none disabled:hover:translate-y-0 transition-all flex items-center gap-2 ml-auto">
              <Plus size={16} /> Add to Sheet
            </button>
          </div>
        </div>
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
    'Netflix': 'netflix.com',
    'Codeforces': 'codeforces.com',
    'LeetCode': 'leetcode.com',
    'AtCoder': 'atcoder.jp',
    'CodeChef': 'codechef.com',
    'CSES': 'cses.fi'
  };
  const domain = domains[company];
  return domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128` : null;
};

// --- Topic Group ---
function TopicGroup({ topic, problems, sheetId, solvedMap, toggle, isCodeforcesSheet, cfSolvedSet, isCustomSheet, onDeleteProblem, onEditProblem }: any) {
  const [isOpen, setIsOpen] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ title: '', rating: '', difficulty: '' });

  const totalInTopic = problems.length;
  const solvedInTopic = problems.filter((p: any) => {
    let isSolved = solvedMap[String(p.id)];
    if (isCodeforcesSheet && p.codeforcesUrl && cfSolvedSet) {
      const cfMatch = p.codeforcesUrl.match(/problem\/(\d+)\/([A-Z0-9]+)/);
      if (cfMatch) {
        const key = `${cfMatch[1]}/${cfMatch[2]}`;
        if (cfSolvedSet.has(key)) {
          isSolved = true;
        }
      }
    }
    return isSolved;
  }).length;
  
  const topicPercent = totalInTopic > 0 ? (solvedInTopic / totalInTopic) * 100 : 0;

  return (
    <div className="bg-surface border border-outline-variant rounded-xl overflow-hidden mb-4 shadow-sm hover:border-outline-variant/80 transition-colors">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-surface hover:bg-surface-container-low transition-colors"
      >
        <div className="flex items-center gap-3">
          <ChevronDown className={`text-on-surface-variant transition-transform ${isOpen ? '' : '-rotate-90'}`} size={18} />
          <span className="font-bold text-on-surface text-lg">{topic}</span>
          <span className="text-xs text-on-surface-variant bg-surface-container-high px-2.5 py-0.5 rounded-full font-bold tracking-wide">
            {solvedInTopic}/{totalInTopic}
          </span>
        </div>
        <div className="w-24 h-1.5 bg-surface-container-high rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-500 ease-out" style={{ width: `${topicPercent}%` }} />
        </div>
      </button>

      {isOpen && (
        <div className="w-full overflow-x-auto border-t border-outline-variant/40">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/50">
                <th className="py-3 px-4 font-bold text-on-surface-variant text-xs w-16 text-center uppercase tracking-wider">Status</th>
                <th className="py-3 px-4 font-bold text-on-surface-variant text-xs uppercase tracking-wider">Problem</th>
                {isCodeforcesSheet && (
                  <th className="py-3 px-4 font-bold text-on-surface-variant text-xs w-24 uppercase tracking-wider">Rating</th>
                )}
                <th className="py-3 px-4 font-bold text-on-surface-variant text-xs w-28 uppercase tracking-wider">Difficulty</th>
                <th className="py-3 px-4 font-bold text-on-surface-variant text-xs w-32 uppercase tracking-wider">Companies</th>
                <th className="py-3 px-4 font-bold text-on-surface-variant text-xs w-24 text-right uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody>
              {problems.map((problem: any) => {
                let isSolved = solvedMap[String(problem.id)];
                
                if (isCodeforcesSheet && problem.codeforcesUrl && cfSolvedSet) {
                  const cfMatch = problem.codeforcesUrl.match(/problem\/(\d+)\/([A-Z0-9]+)/);
                  if (cfMatch) {
                    const key = `${cfMatch[1]}/${cfMatch[2]}`;
                    if (cfSolvedSet.has(key)) {
                      isSolved = true;
                    }
                  }
                }

                return (
                  <tr key={problem.id} className="border-b border-outline-variant/30 hover:bg-surface-container-low transition-colors group">
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => toggle(problem.id)}
                        className={`w-5 h-5 mx-auto rounded-full border-2 flex items-center justify-center transition-all cursor-pointer ${
                          isSolved ? 'bg-green-500 border-green-500 scale-110' : 'border-outline-variant hover:border-primary group-hover:border-primary/50'
                        }`}
                      >
                        {isSolved ? <Check size={12} className="text-white" strokeWidth={3} /> : null}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-medium">
                      {editingId === problem.id ? (
                        <input
                          autoFocus
                          value={editForm.title}
                          onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                          className="w-full bg-surface-container-high border border-outline-variant px-2 py-1 rounded text-sm outline-none focus:border-primary"
                        />
                      ) : (
                        <span className={`text-[15px] transition-colors ${isSolved ? 'text-green-600 dark:text-green-500 font-semibold' : 'text-primary font-semibold group-hover:text-primary/80'}`}>
                          {problem.title}
                        </span>
                      )}
                    </td>
                    {isCodeforcesSheet && (
                      <td className="py-3 px-4">
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md ${
                          (problem.rating || 800) < 1200 ? 'bg-green-500/10 text-green-600 dark:text-green-400' :
                          (problem.rating || 800) < 1600 ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' :
                          (problem.rating || 800) < 1900 ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400' :
                          'bg-red-500/10 text-red-600 dark:text-red-400'
                        }`}>
                          {problem.rating || 800}
                        </span>
                      </td>
                    )}
                    <td className="py-3 px-4">
                      {editingId === problem.id ? (
                        <select
                          value={editForm.difficulty}
                          onChange={(e) => setEditForm({ ...editForm, difficulty: e.target.value })}
                          className="bg-surface-container-high border border-outline-variant px-2 py-1 rounded text-xs outline-none focus:border-primary"
                        >
                          <option>Easy</option>
                          <option>Medium</option>
                          <option>Hard</option>
                        </select>
                      ) : (
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md ${
                          (problem.difficulty || (problem.rating < 900 ? 'Easy' : problem.rating < 1000 ? 'Medium' : 'Hard')) === 'Easy' ? 'bg-green-500/10 text-green-600 dark:text-green-400' :
                          (problem.difficulty || (problem.rating < 900 ? 'Easy' : problem.rating < 1000 ? 'Medium' : 'Hard')) === 'Medium' ? 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400' :
                          'bg-red-500/10 text-red-600 dark:text-red-400'
                        }`}>
                          {problem.difficulty || (problem.rating < 900 ? 'Easy' : problem.rating < 1000 ? 'Medium' : 'Hard')}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center -space-x-2">
                        {(!problem.companies || problem.companies.length === 0) && !isCodeforcesSheet ? (
                          <div title="Custom Link" className="w-6 h-6 rounded-full border border-surface bg-surface-container-high flex items-center justify-center text-on-surface-variant shadow-sm hover:z-10 hover:scale-110 transition-transform">
                            <LinkIcon size={12} />
                          </div>
                        ) : (
                          (problem.companies || (isCodeforcesSheet ? ['Codeforces'] : [])).slice(0, 4).map((c: string, idx: number) => {
                            const logoUrl = getCompanyLogo(c);
                            return logoUrl ? (
                              <img key={idx} src={logoUrl} alt={c} title={c} className="w-6 h-6 rounded-full border border-surface bg-white object-contain p-0.5 shadow-sm hover:z-10 hover:scale-110 transition-transform" />
                            ) : (
                              <div key={idx} title={c} className="w-6 h-6 rounded-full border border-surface bg-surface-container-high flex items-center justify-center text-[8px] font-bold text-on-surface uppercase shadow-sm hover:z-10 hover:scale-110 transition-transform">{c.slice(0,2)}</div>
                            );
                          })
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right flex items-center justify-end gap-2">
                      {isCustomSheet && (
                        <>
                          {editingId === problem.id ? (
                            <>
                              <button onClick={() => {
                                onEditProblem(problem.id, editForm);
                                setEditingId(null);
                              }} className="text-green-500 hover:bg-green-500/10 p-1.5 rounded-lg transition-colors"><Save size={14} /></button>
                              <button onClick={() => setEditingId(null)} className="text-red-500 hover:bg-red-500/10 p-1.5 rounded-lg transition-colors"><X size={14} /></button>
                            </>
                          ) : (
                            <>
                              <button onClick={() => {
                                setEditingId(problem.id);
                                setEditForm({ title: problem.title, rating: problem.rating || '', difficulty: problem.difficulty || 'Medium' });
                              }} className="text-on-surface-variant hover:text-primary hover:bg-primary/10 p-1.5 rounded-lg transition-colors"><Edit2 size={14} /></button>
                              <button onClick={() => onDeleteProblem(problem.id)} className="text-on-surface-variant hover:text-red-500 hover:bg-red-500/10 p-1.5 rounded-lg transition-colors"><Trash2 size={14} /></button>
                            </>
                          )}
                        </>
                      )}
                      {(problem.leetcodeUrl || problem.url) && (
                        <a href={problem.leetcodeUrl || problem.url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs text-on-surface-variant hover:text-primary hover:bg-primary/10 font-bold transition-colors bg-surface-container px-2.5 py-1.5 rounded-lg">
                          Solve <ExternalLink size={14} />
                        </a>
                      )}
                      {problem.codeforcesUrl && (
                        <a href={problem.codeforcesUrl} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs text-on-surface-variant hover:text-red-500 hover:bg-red-500/10 font-bold transition-colors bg-surface-container px-2.5 py-1.5 rounded-lg">
                          Solve <ExternalLink size={14} />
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
  
  const baseSheet = useMemo(() => {
    let sheet = DSA_SHEETS.find(s => s.id === sheetId);
    if (!sheet) {
      try {
        const stored = JSON.parse(localStorage.getItem('academy_custom_sheets') || '[]');
        sheet = stored.find((s: any) => s.id === sheetId);
      } catch { }
    }
    return sheet;
  }, [sheetId]);

  const { solvedMap, toggle } = useSheetProgress(sheetId || '');
  const { solvedSet, isConnected } = useCodeforcesSolvedSlugs();
  const isCodeforcesSheet = baseSheet?.topCompanies?.includes('Codeforces') || sheetId === 'harsh-bhaiya-cp';
  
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

  const handleDeleteProblem = (id: string | number) => {
    const updated = customProblems.filter(p => p.id !== id);
    setCustomProblems(updated);
    localStorage.setItem(`academy_sheet_${sheetId}_problems`, JSON.stringify(updated));
  };

  const handleEditProblem = (id: string | number, updates: any) => {
    const updated = customProblems.map(p => p.id === id ? { ...p, ...updates } : p);
    setCustomProblems(updated);
    localStorage.setItem(`academy_sheet_${sheetId}_problems`, JSON.stringify(updated));
  };

  const isLeetCodeSheet = sheetId === 'blind75';

  if (!baseSheet) {
    return <div className="p-8 text-on-surface">Sheet not found</div>;
  }

  const allProblems = baseSheet.isCustom ? customProblems : baseSheet.problems;
  const total = baseSheet.totalProblems || allProblems.length;

  // Calculate actual solved stats combining manual
  const combinedSolved = useMemo(() => {
    let easy = 0, medium = 0, hard = 0, totalSolved = 0;
    let r1200 = 0, r1600 = 0, r1900 = 0;
    
    allProblems.forEach(p => {
      let isSolved = solvedMap[String(p.id)];
      if (isCodeforcesSheet && p.codeforcesUrl && solvedSet) {
        const cfMatch = p.codeforcesUrl.match(/problem\/(\d+)\/([A-Z0-9]+)/);
        if (cfMatch) {
          const key = `${cfMatch[1]}/${cfMatch[2]}`;
          if (solvedSet.has(key)) {
            isSolved = true;
          }
        }
      }

      if (isSolved) {
        totalSolved++;
        if (isCodeforcesSheet) {
          const r = p.rating || 800;
          if (r < 900) { easy++; }
          else if (r < 1000) { medium++; }
          else { hard++; }
        } else {
          if (p.difficulty === 'Easy') easy++;
          if (p.difficulty === 'Medium') medium++;
          if (p.difficulty === 'Hard') hard++;
        }
      }
    });
    return { easy, medium, hard, r1200, r1600, r1900, total: totalSolved };
  }, [allProblems, solvedMap, isCodeforcesSheet, solvedSet]);

  const topics = Array.from(new Set(allProblems.map(p => p.topic)));

  return (
    <div className="flex-1 h-full flex flex-col overflow-y-auto bg-background p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <Link to="/app/practice" className="inline-flex items-center gap-2 text-on-surface-variant hover:text-on-surface mb-6 font-body-sm transition-colors">
          <ArrowLeft size={16} /> Back to Practice
        </Link>

        <div className="bg-surface border border-outline-variant rounded-[20px] overflow-hidden mb-8 shadow-sm">
          <div className={`p-8 bg-gradient-to-br ${baseSheet.bannerGradient || 'from-primary/10 to-transparent'} flex items-start justify-between relative overflow-hidden shrink-0`}>
            <div className="relative z-10 max-w-[75%]">
              <h1 className="font-headline-lg font-bold text-on-surface leading-tight">{baseSheet.title}</h1>
              <p className="text-on-surface-variant text-sm mt-2 font-medium leading-snug">{baseSheet.description || baseSheet.subtitle}</p>
            </div>
            <div className="opacity-90 relative z-10 scale-125 rotate-[10deg] drop-shadow-lg mr-4 mt-2">
              {renderSheetIcon(baseSheet.icon, "w-16 h-16")}
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-surface/90 pointer-events-none"></div>
          </div>
          
          <div className="p-6 bg-surface relative z-10 flex flex-col gap-6">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-on-surface-variant font-medium flex items-center gap-2">
                <span className="w-4 border-t-2 border-outline-variant"></span>
                {total} challenges
              </span>
            </div>

            <div className="w-full lg:w-1/2">
              <div className="flex justify-between text-xs mb-2 font-bold uppercase tracking-wide">
                <span className="text-on-surface-variant">Progress</span>
                <span className={`${baseSheet.accentColor || 'text-primary'}`}>{combinedSolved.total}/{total} ({total > 0 ? Math.round((combinedSolved.total / total) * 100) : 0}%)</span>
              </div>
              <div className="h-2 bg-surface-container-high rounded-full overflow-hidden">
                <div className={`h-full ${baseSheet.difficultyColor ? baseSheet.difficultyColor.split(' ')[0] : 'bg-primary'} rounded-full transition-all duration-700 ease-out shadow-[0_0_10px_rgba(0,0,0,0.1)]`} style={{ width: `${total > 0 ? Math.round((combinedSolved.total / total) * 100) : 0}%`, backgroundColor: 'currentColor' }} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <div className="flex-1 w-full">
            {baseSheet.isCustom && <CustomSheetSetup sheetId={baseSheet.id} onProblemsAdded={handleProblemsAdded} />}
            
            {topics.map(topic => (
              <TopicGroup 
                key={topic} 
                topic={topic} 
                problems={allProblems.filter((p: any) => p.topic === topic)}
                sheetId={baseSheet.id}
                solvedMap={solvedMap}
                toggle={toggle}
                isCodeforcesSheet={isCodeforcesSheet}
                cfSolvedSet={solvedSet}
                isCustomSheet={baseSheet.isCustom}
                onDeleteProblem={handleDeleteProblem}
                onEditProblem={handleEditProblem}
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
                  <>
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
                  </>
              </div>
            </div>

            <div className="bg-surface border border-outline-variant rounded-2xl p-6 shadow-xl">
              <h3 className="font-bold text-on-surface mb-4">Topics Breakdown</h3>
              <div className="flex flex-col gap-3">
                {topics.map(topic => {
                  const pList = allProblems.filter(p => p.topic === topic);
                  const tTotal = pList.length;
                  const tSolved = pList.filter(p => {
                    let isSolved = solvedMap[String(p.id)];
                    if (isCodeforcesSheet && p.codeforcesUrl && solvedSet) {
                      const cfMatch = p.codeforcesUrl.match(/problem\/(\d+)\/([A-Z0-9]+)/);
                      if (cfMatch) {
                        const key = `${cfMatch[1]}/${cfMatch[2]}`;
                        if (solvedSet.has(key)) {
                          isSolved = true;
                        }
                      }
                    }
                    return isSolved;
                  }).length;
                  const tPercent = tTotal > 0 ? (tSolved / tTotal) * 100 : 0;
                  return (
                    <div key={topic} className="flex flex-col gap-1.5 mb-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-on-surface truncate pr-2">{topic}</span>
                        <span className="text-on-surface-variant w-10 text-right tabular-nums">{tSolved}/{tTotal}</span>
                      </div>
                      <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${tPercent}%` }} />
                      </div>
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

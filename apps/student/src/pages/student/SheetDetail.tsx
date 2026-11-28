import { useState, useMemo, useEffect } from 'react';
import { useParams, Link, useSearchParams, useNavigate } from 'react-router-dom';
import { ChevronDown, ExternalLink, Check, ArrowLeft, Loader2, Link as LinkIcon, Plus, FileText, Sparkles, Database, Code, Search, Trash2, Edit2, Save, X, HelpCircle } from 'lucide-react';
import { DSA_SHEETS } from '../../data/dsaSheets';
import { useSheetProgress } from '../../utils/sheetProgress';
import { useCodeforcesSolvedSlugs } from '../../hooks/useCodeforcesSolvedSlugs';
import { api } from '../../api/axios';
import { useQuery, useQueryClient } from '@tanstack/react-query';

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
  const [companiesInput, setCompaniesInput] = useState('');
  const [isScraping, setIsScraping] = useState(false);
  const [lastFetchedUrl, setLastFetchedUrl] = useState('');
  const [scrapedLogos, setScrapedLogos] = useState<Record<string, string>>({});

  const getCompaniesFromUrl = (url: string) => {
    if (url.includes('leetcode.com')) return ['LeetCode'];
    if (url.includes('codeforces.com')) return ['Codeforces'];
    if (url.includes('atcoder.jp')) return ['AtCoder'];
    if (url.includes('codechef.com')) return ['CodeChef'];
    if (url.includes('cses.fi')) return ['CSES'];
    if (url.includes('naukri.com/code360') || url.includes('codingninjas.com')) return ['Code360'];
    return [];
  };

  useEffect(() => {
    const targetUrl = form.url.trim();
    if (!targetUrl || !targetUrl.startsWith('http') || targetUrl === lastFetchedUrl) {
      return;
    }

    const timeout = setTimeout(async () => {
      setIsScraping(true);
      setLastFetchedUrl(targetUrl);
      try {
        if (targetUrl.includes('leetcode.com')) {
          const match = targetUrl.match(/problems\/([^\/]+)/);
          if (match && match[1]) {
            const titleSlug = match[1];
            const { data } = await api.get(`/student/scrape-leetcode?slug=${titleSlug}`);
            if (data && data.questionTitle) {
              setForm(f => ({ ...f, title: data.questionTitle, difficulty: data.difficulty || 'Medium' }));
              if (data.companies && data.companies.length > 0) {
                setCompaniesInput(data.companies.slice(0, 5).join(', '));
              }
              setIsScraping(false);
              return;
            }
          }
        }

        if (targetUrl.includes('codeforces.com')) {
          const cfMatch = targetUrl.match(/(?:contest\/|problemset\/problem\/)(\d+)\/([A-Z0-9]+)/i);
          if (cfMatch) {
            const contestId = parseInt(cfMatch[1]);
            const index = cfMatch[2].toUpperCase();
            const res = await fetch('https://codeforces.com/api/problemset.problems');
            const data = await res.json();
            if (data.status === 'OK') {
              const problem = data.result.problems.find((p: any) => p.contestId === contestId && p.index === index);
              if (problem) {
                let difficulty = 'Medium';
                if (problem.rating) {
                  if (problem.rating < 1200) difficulty = 'Easy';
                  else if (problem.rating >= 1600) difficulty = 'Hard';
                }
                setForm(f => ({ ...f, title: problem.name, difficulty, rating: problem.rating || '' }));
                setIsScraping(false);
                return;
              }
            }
          }
        }

        if (targetUrl.includes('naukri.com/code360') || targetUrl.includes('codingninjas.com')) {
          const match = targetUrl.match(/problems\/([^\/\?]+)/);
          if (match && match[1]) {
            const slug = match[1];
            try {
              const { data } = await api.get('/student/scrape-code360?slug=' + slug);
              if (data && data.data && data.data.offerable && data.data.offerable.problem) {
                const prob = data.data.offerable.problem;
                const companies: string[] = [];
                let logos: Record<string, string> = {};
                if (prob.company_list && prob.company_list.length > 0) {
                  prob.company_list.forEach((c: any) => {
                    companies.push(c.name);
                    if (c.logo_url && c.logo_url !== 'NA') logos[c.name] = c.logo_url;
                  });
                }
                const diff = prob.difficulty === 'EASY' ? 'Easy' : prob.difficulty === 'HARD' ? 'Hard' : 'Medium';
                setForm(f => ({ ...f, title: prob.name, difficulty: diff }));
                if (companies.length > 0) {
                  setCompaniesInput(companies.join(', '));
                  setScrapedLogos(logos);
                }
                setIsScraping(false);
                return;
              }
            } catch (err) {
              console.error("Code360 scrape error:", err);
            }
          }
        }

        // Fallback to generic scraper for other sites using backend proxy
        const { data } = await api.get('/student/scrape?url=' + encodeURIComponent(targetUrl));
        const html = data.contents;
        let title = '';
        const tMatch = html.match(/<title>(.*?)<\/title>/);
        if (tMatch) {
          title = tMatch[1].replace(' - LeetCode', '').replace(' | CodeChef', '').replace('CSES - ', '').replace(' - CSES', '').trim();
          if (title.includes('Just a moment') || title.includes('Attention Required')) {
            title = ''; // Ignore Cloudflare anti-bot pages
          }
        }
        if (title) setForm(f => ({ ...f, title }));
      } catch (e) {
        console.error(e);
      }
      setIsScraping(false);
    }, 800);

    return () => clearTimeout(timeout);
  }, [form.url, lastFetchedUrl]);

  const handleAdd = () => {
    const customCompanies = companiesInput.split(',').map(c => c.trim()).filter(Boolean);
    const finalCompanies = customCompanies.length > 0 ? customCompanies : getCompaniesFromUrl(form.url);

    const newProblem = {
      id: Date.now(),
      title: form.title,
      url: form.url,
      difficulty: form.difficulty,
      rating: '', 
      topic: getCompaniesFromUrl(form.url)[0] || 'Other Links',
      companies: finalCompanies,
      companyLogos: Object.keys(scrapedLogos).length > 0 ? scrapedLogos : undefined
    };
    onProblemsAdded([newProblem]);
    setForm({ title: '', url: '', difficulty: 'Medium' });
    setCompaniesInput('');
    setScrapedLogos({});
    setLastFetchedUrl('');
  };

  return (
    <div className="bg-surface border border-outline-variant rounded-[24px] p-6 lg:p-8 mb-8 shadow-sm relative overflow-hidden group transition-all hover:border-primary">
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none transition-transform group-hover:scale-110" />
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 relative z-10 border-b border-outline-variant pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <Sparkles size={20} />
          </div>
          <div>
            <h3 className="font-display font-bold text-lg text-on-surface">Curate Your Sheet</h3>
            <p className="text-on-surface-variant text-sm">Add problems to build your ultimate problem set.</p>
          </div>
        </div>
      </div>

      <div className="relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="col-span-1">
            <div className="flex items-center gap-2 mb-2">
              <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">Problem URL</label>
              <div className="relative flex items-center">
                <HelpCircle size={14} className="peer text-on-surface-variant/50 hover:text-primary cursor-help transition-colors" />
                <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-64 p-3 bg-surface border border-outline-variant rounded-xl shadow-xl opacity-0 invisible peer-hover:opacity-100 peer-hover:visible transition-all z-50 pointer-events-none">
                  <p className="text-[11px] text-on-surface-variant leading-relaxed">
                    <span className="font-bold text-on-surface block mb-1">Supported Platforms:</span>
                    LeetCode, Code360 (Coding Ninjas), Codeforces, CodeChef, and GeeksForGeeks.
                    <br/><br/>
                    Pasting a link from these platforms will automatically fetch the problem title, difficulty, and companies.
                  </p>
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-full w-3 h-3 bg-surface border-t border-l border-outline-variant rotate-45 -mb-1.5"></div>
                </div>
              </div>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-on-surface-variant">
                <LinkIcon size={16} />
              </div>
              <input placeholder="https://leetcode.com/..." value={form.url} onChange={e => setForm({...form, url: e.target.value})}
                className="w-full pl-10 pr-10 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:ring-2 focus:ring-primary/40 focus:bg-surface outline-none transition-all" />
              {isScraping && (
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-primary">
                  <Loader2 size={16} className="animate-spin" />
                </div>
              )}
            </div>
            <div className="mt-2 text-[10px] text-on-surface-variant/80">
              <span className="font-bold text-primary">CF Rating:</span> Easy &lt; 1200 &bull; Medium 1200-1599 &bull; Hard &ge; 1600
            </div>
          </div>

          <div className="col-span-1">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2 block">Problem Title</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-on-surface-variant">
                <FileText size={16} />
              </div>
              <input placeholder="e.g. Two Sum" value={form.title} onChange={e => setForm({...form, title: e.target.value})}
                className="w-full pl-10 pr-3 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:ring-2 focus:ring-primary/40 focus:bg-surface outline-none transition-all" />
            </div>
            <div className="mt-2 text-[10px] text-on-surface-variant/80">
              Auto-filled if URL is recognized.
            </div>
          </div>
          
          <div className="col-span-1 md:col-span-2">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2 block">Companies (Optional)</label>
            <div className="relative">
              <input placeholder="e.g. Google, Amazon, Microsoft" value={companiesInput} onChange={e => setCompaniesInput(e.target.value)}
                className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:ring-2 focus:ring-primary/40 focus:bg-surface outline-none transition-all" />
            </div>
            <div className="mt-2 text-[10px] text-on-surface-variant/80">
              Separate multiple companies with commas. If left empty, the platform icon will be used.
            </div>
          </div>
        </div>
        
        <div className="mt-6 pt-5 border-t border-outline-variant flex flex-wrap justify-between items-center gap-4">
          {form.title && form.difficulty && (
            <div className="text-xs flex items-center gap-2 bg-surface-container px-3 py-1.5 rounded-lg border border-outline-variant">
              <span className="text-on-surface-variant font-medium">Difficulty:</span>
              <span className={`font-bold ${form.difficulty === 'Easy' ? 'text-green-500' : form.difficulty === 'Medium' ? 'text-yellow-500' : 'text-red-500'}`}>{form.difficulty}</span>
            </div>
          )}
          <button onClick={handleAdd} disabled={!form.title}
            className="px-6 py-2.5 bg-primary text-on-primary text-sm font-bold rounded-xl hover:shadow-lg hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:shadow-none disabled:hover:translate-y-0 transition-all flex items-center gap-2 ml-auto">
            <Plus size={16} strokeWidth={3} /> Add to Sheet
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Helper to get company logo ---
const getCompanyLogo = (company: string) => {
  if (company === 'LeetCode') return 'https://upload.wikimedia.org/wikipedia/commons/1/19/LeetCode_logo_black.png';
  if (company === 'Code360') return 'https://www.google.com/s2/favicons?domain=codingninjas.com&sz=64';
  if (company === 'ZIGRAM') return 'https://files.codingninjas.in/zigram-16111.webp';
  
  const domains: Record<string, string> = {
    'Meta': 'meta.com',
    'Amazon': 'amazon.com',
    'Google': 'google.com',
    'Apple': 'apple.com',
    'Microsoft': 'microsoft.com',
    'Adobe': 'adobe.com',
    'Netflix': 'netflix.com',
    'Codeforces': 'codeforces.com',
    'AtCoder': 'atcoder.jp',
    'CodeChef': 'codechef.com',
    'CSES': 'cses.fi',
    'Coding Ninjas': 'codingninjas.com'
  };
  
  let domain = domains[company];
  if (!domain) {
    // Basic heuristic to guess the domain for arbitrary companies
    domain = `${company.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;
  }
  
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
};

// --- Topic Group ---
function TopicGroup({ topic, problems, sheetId, solvedMap, toggle, isCodeforcesSheet, cfSolvedSet, isEditingSheet, onDeleteProblem, onEditProblem }: any) {
  const [isOpen, setIsOpen] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ title: '', rating: '', difficulty: '' });

  useEffect(() => {
    if (!isEditingSheet) {
      setEditingId(null);
    }
  }, [isEditingSheet]);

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
    <div className="w-full block bg-surface border border-outline-variant rounded-xl overflow-hidden mb-4 shadow-sm hover:border-outline-variant transition-colors">
      <div 
        role="button"
        tabIndex={0}
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={(e) => e.key === 'Enter' && setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-surface hover:bg-surface-container-low transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        <div className="flex items-center gap-3">
          <ChevronDown className={`text-on-surface-variant transition-transform ${isOpen ? '' : '-rotate-90'}`} size={18} />
          <span className="font-bold text-on-surface text-lg">{topic}</span>
          <span className="text-xs text-on-surface-variant bg-surface-container-high px-2.5 py-0.5 rounded-full font-bold tracking-wide">
            {solvedInTopic}/{totalInTopic}
          </span>
        </div>
        <div className="w-24 h-1.5 bg-surface-container-high rounded-full overflow-hidden shrink-0">
          <div className="h-full bg-primary rounded-full transition-all duration-500 ease-out" style={{ width: `${topicPercent}%` }} />
        </div>
      </div>

      {isOpen && (
        <div className="w-full overflow-x-auto border-t border-outline-variant">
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
                  <tr key={problem.id} className="border-b border-outline-variant hover:bg-surface-container-low transition-colors group">
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => toggle(problem.id)}
                        className={`w-5 h-5 mx-auto rounded-full border-2 flex items-center justify-center transition-all cursor-pointer ${
                          isSolved ? 'bg-green-500 border-green-500 scale-110' : 'border-outline-variant hover:border-primary group-hover:border-primary'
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
                            const logoUrl = problem.companyLogos?.[c] || getCompanyLogo(c);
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
                      {isEditingSheet && (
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
                          className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant hover:text-primary hover:bg-primary/10 font-bold transition-colors bg-surface-container px-2.5 py-1.5 rounded-lg">
                          Solve
                          {(() => {
                            let domain = '';
                            try { domain = new URL(problem.leetcodeUrl || problem.url).hostname; } catch (e) {}
                            let iconSrc = '';
                            if (domain.includes('leetcode.com')) iconSrc = 'https://leetcode.com/favicon.ico';
                            else if (domain.includes('codeforces.com')) iconSrc = 'https://codeforces.org/s/0/favicon-32x32.png';
                            else if (domain.includes('codechef.com')) iconSrc = 'https://cdn.codechef.com/favicon.ico';
                            else if (domain.includes('geeksforgeeks.org')) iconSrc = 'https://media.geeksforgeeks.org/wp-content/cdn-uploads/gfg_favicon.png';
                            else if (domain.includes('codingninjas.com') || domain.includes('naukri.com')) iconSrc = 'https://files.codingninjas.in/0000000000000723.ico';
                            else if (domain.includes('hackerrank.com')) iconSrc = 'https://hrcdn.net/fcore/assets/favicon-bbam-1533908866.ico';

                            return iconSrc ? (
                              <img 
                                src={iconSrc} 
                                alt="Platform"
                                className="w-3.5 h-3.5 rounded-sm object-contain bg-white"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = 'none';
                                  (e.target as HTMLElement).nextElementSibling?.classList.remove('hidden');
                                }}
                              />
                            ) : null;
                          })()}
                          <span className={(() => {
                            let hasDomain = false;
                            try { hasDomain = !!new URL(problem.leetcodeUrl || problem.url).hostname; } catch (e) {}
                            return hasDomain ? "hidden" : "";
                          })()}><ExternalLink size={14} /></span>
                        </a>
                      )}
                      {problem.codeforcesUrl && (
                        <a href={problem.codeforcesUrl} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
                          className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant hover:text-red-500 hover:bg-red-500/10 font-bold transition-colors bg-surface-container px-2.5 py-1.5 rounded-lg">
                          Solve
                          <img src={`https://codeforces.org/s/0/favicon-32x32.png`} alt="Codeforces" className="w-3.5 h-3.5 rounded-sm object-contain bg-white" />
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
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isEditingSheet, setIsEditingSheet] = useState(searchParams.get('edit') === 'true');
  
  const { data: customSheetsData, isLoading: isLoadingSheets } = useQuery({
    queryKey: ['customSheets'],
    queryFn: async () => {
      const res = await api.get('/student/custom-sheets');
      return res.data;
    }
  });
  const customSheets = Array.isArray(customSheetsData) ? customSheetsData : [];

  const baseSheet = useMemo(() => {
    let sheet = DSA_SHEETS.find(s => s.id === sheetId);
    if (!sheet && customSheets.length > 0) {
      sheet = customSheets.find((s: any) => s.id === sheetId);
    }
    return sheet;
  }, [sheetId, customSheets]);

  const { solvedMap, toggle } = useSheetProgress(sheetId || '');
  const { solvedSet, isConnected } = useCodeforcesSolvedSlugs();
  const isCodeforcesSheet = (baseSheet?.topCompanies as string[] | undefined)?.includes('Codeforces') || sheetId === 'harsh-bhaiya-cp';
  
  // Custom Sheet Storage
  const customProblems: any[] = useMemo(() => {
    if (!baseSheet?.isCustom) return [];
    let p = baseSheet.problems;
    if (typeof p === 'string') {
      try { p = JSON.parse(p); } catch { p = []; }
    }
    return Array.isArray(p) ? p : [];
  }, [baseSheet]);

  const handleProblemsAdded = async (newProbs: any[]) => {
    try {
      const updated = [...customProblems, ...newProbs];
      
      // Optimistic Update for instant UI reflection
      queryClient.setQueryData(['customSheets'], (oldData: any) => {
        if (!Array.isArray(oldData)) return oldData;
        return oldData.map((sheet: any) => 
          sheet.id === sheetId ? { ...sheet, problems: updated } : sheet
        );
      });

      await api.put(`/student/custom-sheets/${sheetId}`, { problems: updated });
      queryClient.invalidateQueries({ queryKey: ['customSheets'] });
    } catch (err) {
      console.error('Failed to add problems:', err);
    }
  };

  const handleDeleteProblem = async (id: string | number) => {
    const updated = customProblems.filter((p: any) => p.id !== id);
    await api.put(`/student/custom-sheets/${sheetId}`, { problems: updated });
    queryClient.invalidateQueries({ queryKey: ['customSheets'] });
  };

  const handleEditProblem = async (id: string | number, updates: any) => {
    const updated = customProblems.map((p: any) => p.id === id ? { ...p, ...updates } : p);
    await api.put(`/student/custom-sheets/${sheetId}`, { problems: updated });
    queryClient.invalidateQueries({ queryKey: ['customSheets'] });
  };

  const [isDeleting, setIsDeleting] = useState(false);
  const [editTitle, setEditTitle] = useState(baseSheet?.title || '');

  useEffect(() => {
    if (baseSheet?.title && !editTitle) {
      setEditTitle(baseSheet.title);
    }
  }, [baseSheet?.title]);
  const handleDeleteSheet = async () => {
    if (!confirm('Are you sure you want to delete this sheet?')) return;
    setIsDeleting(true);
    try {
      await api.delete(`/student/custom-sheets/${sheetId}`);
      queryClient.invalidateQueries({ queryKey: ['customSheets'] });
      navigate('/app/practice');
    } catch (err) {
      console.error(err);
      setIsDeleting(false);
    }
  };

  const isLeetCodeSheet = sheetId === 'blind75';

  const rawProblems = baseSheet?.isCustom ? customProblems : (baseSheet?.problems || []);
  
  const allProblems = useMemo(() => {
    if (!baseSheet?.isCustom) return rawProblems;
    return rawProblems.map((p: any) => {
      let platform = p.topic || 'Other Links';
      if (p.url) {
        if (p.url.includes('leetcode.com')) platform = 'LeetCode';
        else if (p.url.includes('codeforces.com')) platform = 'Codeforces';
        else if (p.url.includes('atcoder.jp')) platform = 'AtCoder';
        else if (p.url.includes('codechef.com')) platform = 'CodeChef';
        else if (p.url.includes('cses.fi')) platform = 'CSES';
        else if (p.url.includes('naukri.com/code360') || p.url.includes('codingninjas.com')) platform = 'Code360';
      }
      return { ...p, topic: platform };
    });
  }, [rawProblems, baseSheet?.isCustom]);

  const total = baseSheet?.totalProblems || allProblems.length;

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

  if (isLoadingSheets && !DSA_SHEETS.find(s => s.id === sheetId)) {
    return (
      <div className="flex-1 h-full flex flex-col items-center justify-center text-on-surface-variant gap-3 bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="font-medium text-sm">Loading sheet...</p>
      </div>
    );
  }

  if (!baseSheet) {
    return <div className="p-8 text-on-surface">Sheet not found</div>;
  }

  return (
    <div className="flex-1 h-full flex flex-col overflow-y-auto bg-background p-6 lg:p-8">
      <div className="max-w-6xl mx-auto w-full">
        <Link to="/app/practice" className="inline-flex items-center gap-2 text-on-surface-variant hover:text-on-surface mb-6 font-body-sm transition-colors">
          <ArrowLeft size={16} /> Back to Practice
        </Link>

        <div className="bg-surface border border-outline-variant rounded-[24px] overflow-hidden mb-8 shadow-sm">
          <div className={`px-8 py-10 lg:px-12 lg:py-12 bg-gradient-to-br ${baseSheet.bannerGradient || 'from-primary/10 via-surface to-background'} flex flex-col lg:flex-row lg:items-start justify-between relative overflow-hidden shrink-0`}>
            {/* Soft background blobs */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-[80px] -mr-20 -mt-20 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-80 h-80 bg-secondary/10 rounded-full blur-[60px] -ml-20 -mb-20 pointer-events-none" />

            <div className="relative z-10 max-w-[80%] flex-1">
              <div className="flex items-center gap-3 mb-4">
                <span className="px-3 py-1 bg-surface-container text-primary font-bold text-[11px] uppercase tracking-wider rounded border border-primary">
                  {baseSheet.isCustom ? 'Custom Sheet' : 'Curated Path'}
                </span>
              </div>
              {baseSheet.isCustom && isEditingSheet ? (
                <div className="relative group w-full max-w-2xl flex items-center mb-2">
                  <input 
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={async (e) => {
                      if (e.key === 'Enter') {
                        if (editTitle !== baseSheet.title && editTitle.trim() !== '') {
                          try {
                            const newTitle = editTitle.trim();
                            await api.put(`/student/custom-sheets/${sheetId}`, { title: newTitle });
                            queryClient.setQueryData(['customSheets'], (oldData: any) => {
                              if (!Array.isArray(oldData)) return oldData;
                              return oldData.map((s: any) => s.id === sheetId ? { ...s, title: newTitle } : s);
                            });
                            queryClient.invalidateQueries({ queryKey: ['customSheets'] });
                          } catch (err) {
                            console.error('Failed to update title', err);
                          }
                        } else {
                          setEditTitle(baseSheet.title); // revert if empty
                        }
                        setIsEditingSheet(false);
                      } else if (e.key === 'Escape') {
                        setEditTitle(baseSheet.title);
                        setIsEditingSheet(false);
                      }
                    }}
                    className="font-display font-extrabold text-4xl lg:text-5xl text-on-surface leading-tight tracking-tight bg-transparent border border-transparent focus:border-outline-variant hover:border-outline-variant focus:bg-surface/40 hover:bg-surface/20 outline-none px-3 py-1.5 -ml-3 w-full transition-all rounded-xl"
                    placeholder="Enter sheet name..."
                    onClick={(e) => e.stopPropagation()}
                    autoFocus
                  />
                  <div className="absolute right-4 text-on-surface-variant opacity-0 group-hover:opacity-50 group-focus-within:opacity-100 transition-opacity pointer-events-none">
                    <Edit2 size={24} />
                  </div>
                </div>
              ) : (
                <h1 className="font-display font-extrabold text-4xl lg:text-5xl text-on-surface leading-tight tracking-tight mb-2">{baseSheet.title}</h1>
              )}
              {baseSheet.description || baseSheet.subtitle ? (
                <p className="text-on-surface-variant text-sm lg:text-base font-medium leading-relaxed max-w-2xl mt-3">{baseSheet.description || baseSheet.subtitle}</p>
              ) : null}
            </div>
            
            {baseSheet.isCustom ? (
              <div className="opacity-100 relative z-10 flex items-center gap-3 mt-6 lg:mt-0">
                <button 
                  onClick={async () => {
                    if (isEditingSheet) {
                      if (editTitle !== baseSheet.title && editTitle.trim() !== '') {
                        try {
                          const newTitle = editTitle.trim();
                          await api.put(`/student/custom-sheets/${sheetId}`, { title: newTitle });
                          queryClient.setQueryData(['customSheets'], (oldData: any) => {
                            if (!Array.isArray(oldData)) return oldData;
                            return oldData.map((s: any) => s.id === sheetId ? { ...s, title: newTitle } : s);
                          });
                          queryClient.invalidateQueries({ queryKey: ['customSheets'] });
                        } catch (err) {
                          console.error('Failed to update title', err);
                        }
                      } else {
                        setEditTitle(baseSheet.title); // revert if empty or unchanged
                      }
                    }
                    setIsEditingSheet(!isEditingSheet);
                  }} 
                  className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${isEditingSheet ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface border border-outline-variant hover:border-primary hover:text-primary shadow-sm'}`}
                >
                  {isEditingSheet ? <Check size={18} /> : <Edit2 size={18} />}
                  <span className="hidden sm:inline">{isEditingSheet ? 'Done Editing' : 'Edit Sheet'}</span>
                </button>
                {isEditingSheet && (
                  <button 
                    onClick={handleDeleteSheet} 
                    disabled={isDeleting} 
                    className="bg-error/10 text-error hover:bg-error hover:text-on-error px-4 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center"
                    title="Delete Sheet"
                  >
                    {isDeleting ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                  </button>
                )}
              </div>
            ) : (
              <div className="opacity-80 relative z-10 mt-6 lg:mt-0">
                {renderSheetIcon(baseSheet.icon, "w-16 h-16")}
              </div>
            )}
          </div>
          
          <div className="px-8 py-6 lg:px-12 bg-surface border-t border-outline-variant relative z-10 flex flex-col gap-5">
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
                <div className={`h-full ${baseSheet.difficultyColor ? baseSheet.difficultyColor.split(' ')[0] : 'bg-primary'} rounded-full transition-all duration-700 ease-out`} style={{ width: `${total > 0 ? Math.round((combinedSolved.total / total) * 100) : 0}%`, backgroundColor: 'currentColor' }} />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 items-start w-full">
          <div className="w-full min-w-0 flex flex-col gap-4">
            {baseSheet.isCustom && isEditingSheet && <CustomSheetSetup sheetId={baseSheet.id} onProblemsAdded={handleProblemsAdded} />}
            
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
                isEditingSheet={baseSheet.isCustom && isEditingSheet}
                onDeleteProblem={handleDeleteProblem}
                onEditProblem={handleEditProblem}
              />
            ))}

            {allProblems.length === 0 && (
              <div className="text-center p-12 bg-surface border border-outline-variant rounded-xl text-on-surface-variant">
                {baseSheet.isCustom ? (isEditingSheet ? 'Add your first problem above to get started!' : 'No problems added yet. Click "Edit Sheet" to start curating!') : 'Problems coming soon for this roadmap.'}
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
                    <div className="bg-surface-container-low p-2 rounded-xl border border-outline-variant">
                      <div className="text-green-400 font-bold text-xl">{combinedSolved.easy}</div>
                      <div className="text-on-surface-variant text-[10px] uppercase tracking-wider font-bold mt-1">Easy</div>
                    </div>
                    <div className="bg-surface-container-low p-2 rounded-xl border border-outline-variant">
                      <div className="text-yellow-400 font-bold text-xl">{combinedSolved.medium}</div>
                      <div className="text-on-surface-variant text-[10px] uppercase tracking-wider font-bold mt-1">Medium</div>
                    </div>
                    <div className="bg-surface-container-low p-2 rounded-xl border border-outline-variant">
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

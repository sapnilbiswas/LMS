import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { useQuery } from '@tanstack/react-query';
import { Code2, Search, Play, Check, Clock, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Skeleton } from '../../components/ui/Skeleton';
import { DSA_SHEETS } from '../../data/dsaSheets';
import { useSheetProgress } from '../../utils/sheetProgress';

const getCompanyLogo = (company: string) => {
  const domains: Record<string, string> = {
    'Meta': 'meta.com',
    'Amazon': 'amazon.com',
    'Google': 'google.com',
    'Apple': 'apple.com',
    'Microsoft': 'microsoft.com',
    'Adobe': 'adobe.com',
    'Netflix': 'netflix.com',
    'Codeforces': 'codeforces.com'
  };
  // Handle uppercase cases just in case
  const domain = domains[company] || domains[company.charAt(0).toUpperCase() + company.slice(1).toLowerCase()];
  return domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128` : null;
};

function SheetCard({ sheet }: { sheet: any }) {
  const navigate = useNavigate();
  const { solved } = useSheetProgress(sheet.id);
  const total = sheet.totalProblems || sheet.problems.length;
  const percent = total > 0 ? Math.round((solved / total) * 100) : 0;

  return (
    <div 
      onClick={() => navigate(`/app/practice/sheet/${sheet.id}`)}
      className="bg-surface border border-outline-variant rounded-2xl overflow-hidden cursor-pointer hover:border-primary/50 hover:shadow-xl hover:shadow-primary/5 transition-all group flex flex-col h-full"
    >
      <div className={`h-24 bg-gradient-to-br ${sheet.bannerGradient} flex items-center justify-between p-5 relative overflow-hidden shrink-0`}>
        <div className="relative z-10">
          <h3 className="font-headline-sm font-bold text-on-surface text-lg leading-tight">{sheet.title}</h3>
          <p className="text-on-surface-variant text-[11px] mt-1 font-medium">{sheet.subtitle}</p>
        </div>
        <span className="text-4xl opacity-90 relative z-10">{sheet.icon}</span>
        <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent opacity-50 pointer-events-none"></div>
      </div>

      <div className="p-5 flex flex-col gap-4 flex-1">
        <div className="flex items-center gap-3 text-xs">
          <span className={`font-bold ${sheet.difficultyColor}`}>{sheet.difficulty}</span>
          <span className="text-on-surface-variant">•</span>
          <span className="text-on-surface-variant font-medium">{total} problems</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {sheet.topCompanies?.map((company: string) => {
            const logoUrl = getCompanyLogo(company);
            return (
              <span key={company} className="flex items-center gap-1.5 px-2 py-1 bg-surface border border-outline-variant/50 text-on-surface-variant text-[10px] rounded font-semibold tracking-wide uppercase">
                {logoUrl && <img src={logoUrl} alt={company} className="w-3.5 h-3.5 object-contain" />}
                {company}
              </span>
            );
          })}
        </div>

        <p className="text-on-surface-variant text-xs leading-relaxed line-clamp-2 mt-auto">{sheet.description}</p>

        {total > 0 && (
          <div className="mt-2">
            <div className="flex justify-between text-[10px] mb-1.5 font-bold uppercase tracking-wider">
              <span className="text-on-surface-variant">Progress</span>
              <span className={`${sheet.accentColor}`}>{solved}/{total} ({percent}%)</span>
            </div>
            <div className="h-1.5 bg-surface-container-high rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${percent}%` }} />
            </div>
          </div>
        )}

        <button className="w-full py-2 bg-surface-container-high text-on-surface font-bold rounded-lg text-xs hover:bg-primary hover:text-on-primary transition-colors mt-2">
          {sheet.isCustom && total === 0 ? 'Set Up Sheet' : 'View Roadmap'}
        </button>
      </div>
    </div>
  );
}


const AVAILABLE_TOPICS = [
  'Array', 'String', 'Hash Table', 'Math', 'Dynamic Programming', 
  'Sorting', 'Greedy', 'Database', 'Tree', 'Binary Search', 'Matrix', 'Two Pointers'
];

export function PracticeArchive() {
  const [searchQuery, setSearchQuery] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [page, setPage] = useState(1);

  const [debouncedParams, setDebouncedParams] = useState({ searchQuery, difficulty, selectedTags, page });

  // Reset page to 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, difficulty, selectedTags]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      setDebouncedParams({ searchQuery, difficulty, selectedTags, page });
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, difficulty, selectedTags, page]);

  const { data, isLoading } = useQuery({
    queryKey: ['problems', debouncedParams],
    queryFn: async () => {
      const params: any = {};
      if (debouncedParams.searchQuery) params.q = debouncedParams.searchQuery;
      if (debouncedParams.difficulty && debouncedParams.difficulty !== 'All Difficulties') params.difficulty = debouncedParams.difficulty;
      if (debouncedParams.selectedTags.length > 0) params.tags = debouncedParams.selectedTags.join(',');
      if (debouncedParams.page > 1) params.page = debouncedParams.page;

      const res = await api.get('/problems', { params });
      return res.data;
    }
  });

  const problems = data?.data || [];
  const totalPages = data?.meta?.totalPages || 1;

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
      <div className="p-8 max-w-7xl mx-auto w-full flex flex-col gap-8">
        <header className="flex justify-between items-end shrink-0">
          <div>
            <h1 className="font-headline-lg font-bold text-on-background mb-2 flex items-center gap-2">
              <Code2 className="text-primary" /> Practice Archive
            </h1>
            <p className="text-on-surface-variant font-body-md">Hone your skills with past contest problems and standard algorithms.</p>
          </div>
        </header>

        {/* Curated Roadmaps Section */}
        <section className="shrink-0 mb-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-headline-sm font-bold text-on-surface text-xl">Curated Roadmaps</h2>
            <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-full uppercase tracking-wider">Popular</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {DSA_SHEETS.map(sheet => (
              <SheetCard key={sheet.id} sheet={sheet} />
            ))}
          </div>
        </section>

        {/* Standard Practice Section */}
        <div className="flex items-center justify-between mt-4 mb-2 shrink-0">
          <h2 className="font-headline-sm font-bold text-on-surface text-xl">All Problems</h2>
        </div>
        
        <div className="bg-surface border border-outline-variant rounded-xl flex-1 flex flex-col min-h-[500px]">
          <div className="p-4 border-b border-outline-variant flex gap-4 bg-surface-container-low relative rounded-t-xl z-20">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" size={18} />
              <input 
                type="text"
                placeholder="Search problems by title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-surface text-on-surface border border-outline-variant rounded-lg text-sm focus:ring-1 focus:ring-primary focus:border-primary outline-none placeholder:text-on-surface-variant/50"
              />
            </div>
            
            <button 
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`px-4 py-2 border rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors ${
                isFilterOpen || difficulty || selectedTags.length > 0
                  ? 'bg-primary/10 border-primary text-primary'
                  : 'bg-surface border-outline-variant text-on-surface hover:bg-surface-variant'
              }`}
            >
              <Filter size={16} /> Filter
              {(difficulty || selectedTags.length > 0) && (
                <span className="bg-primary text-on-primary w-5 h-5 rounded-full flex items-center justify-center text-[10px]">
                  {(difficulty ? 1 : 0) + selectedTags.length}
                </span>
              )}
            </button>

            {isFilterOpen && (
              <div className="absolute top-[calc(100%+0.5rem)] left-4 w-96 max-w-[calc(100vw-2rem)] bg-surface border border-outline-variant rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.2)] z-50 overflow-hidden flex flex-col">
                <div className="p-4 border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
                  <h3 className="font-bold text-on-surface">Filters</h3>
                  <button 
                    onClick={() => {
                      setDifficulty('');
                      setSelectedTags([]);
                    }}
                    className="text-xs text-primary font-bold hover:underline"
                  >
                    Reset
                  </button>
                </div>
                
                <div className="p-4 flex flex-col gap-6 max-h-[60vh] overflow-y-auto scrollbar-thin">
                  <div>
                    <label className="text-xs font-bold text-on-surface-variant mb-2 block uppercase tracking-wider">Difficulty</label>
                    <select 
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                      className="w-full bg-surface text-on-surface border border-outline-variant rounded-lg px-4 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="">All Difficulties</option>
                      <option value="EASY">Easy</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HARD">Hard</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-on-surface-variant mb-2 block uppercase tracking-wider">Topics</label>
                    <div className="flex flex-wrap gap-2">
                      {AVAILABLE_TOPICS.map(topic => {
                        const isSelected = selectedTags.includes(topic);
                        return (
                          <button
                            key={topic}
                            onClick={() => {
                              if (isSelected) {
                                setSelectedTags(selectedTags.filter(t => t !== topic));
                              } else {
                                setSelectedTags([...selectedTags, topic]);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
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
                
                <div className="p-4 border-t border-outline-variant bg-surface-container-low flex justify-end">
                  <button
                    onClick={() => setIsFilterOpen(false)}
                    className="bg-primary text-on-primary font-bold py-2 px-6 rounded-lg text-sm hover:bg-primary/90 transition-colors"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-auto">
            <table className="w-full text-left whitespace-nowrap">
              <thead className="bg-surface-container sticky top-0 z-10 border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Title</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Difficulty</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant">Status</th>
                  <th className="px-6 py-3 font-label-caps text-on-surface-variant text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {isLoading ? (
                  Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-6 py-4"><Skeleton className="h-6 w-48" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-6 w-16" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-6 w-24" /></td>
                      <td className="px-6 py-4 text-right"><Skeleton className="h-6 w-16 ml-auto" /></td>
                    </tr>
                  ))
                ) : problems.map((prob: any) => (
                  <tr key={prob.id} className="hover:bg-surface-container-lowest transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-body-md font-semibold text-on-surface">
                        {prob.displayId ? `${prob.displayId}. ` : ''}{prob.title}
                      </div>
                      {prob.tags && prob.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {prob.tags.map((tag: string) => (
                            <span key={tag} className="px-1.5 py-0.5 rounded text-[10px] bg-surface-variant text-on-surface-variant font-label-caps">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2 py-1 rounded font-label-caps text-[10px] ${
                        prob.difficulty === 'EASY' ? 'bg-[green]/10 text-[green]' :
                        prob.difficulty === 'MEDIUM' ? 'bg-[#ff9900]/10 text-[#ff9900]' :
                        'bg-error-container text-on-error-container'
                      }`}>
                        {prob.difficulty}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {prob.status === 'SOLVED' ? (
                        <span className="text-[green] font-bold text-sm flex items-center gap-1.5"><Check size={16}/> Solved</span>
                      ) : prob.status === 'ATTEMPTED' ? (
                        <span className="text-[#ff9900] font-bold text-sm flex items-center gap-1.5"><Clock size={16}/> Attempted</span>
                      ) : (
                        <span className="text-on-surface-variant text-sm">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link 
                        to={`/app/practice/${prob.id}`}
                        className="inline-flex items-center gap-2 text-primary hover:text-primary/80 font-body-sm font-semibold transition-colors"
                      >
                        <Play size={16} /> Solve
                      </Link>
                    </td>
                  </tr>
                ))}
                {problems.length === 0 && !isLoading && (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-on-surface-variant">
                      No practice problems available yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-outline-variant bg-surface flex items-center justify-between">
              <span className="text-sm text-on-surface-variant font-medium">
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="p-2 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-variant disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  className="p-2 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-variant disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

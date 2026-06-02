import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/axios';
import { 
  ChevronLeft, 
  User, 
  School, 
  Flame, 
  Zap, 
  Calendar, 
  Trophy, 
  Target, 
  Activity, 
  CheckCircle2, 
  Clock, 
  Code2, 
  Sparkles,
  Mail
} from 'lucide-react';

export function StudentProfile() {
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStudentProfile();
  }, [id]);

  const fetchStudentProfile = async () => {
    try {
      const { data } = await api.get(`/super/students/${id}`);
      setProfile(data);
    } catch (err: any) {
      console.error('Failed to fetch student profile:', err);
      setError(err.response?.data?.error?.message || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 p-8 flex flex-col items-center justify-center h-full bg-background text-on-surface">
        <span className="animate-pulse text-lg text-on-surface-variant font-semibold">Loading student profile...</span>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex-1 p-8 flex flex-col items-center justify-center h-full bg-background text-on-surface">
        <div className="text-error font-bold mb-4">{error || 'Student not found.'}</div>
        <Link to="/super/students" className="text-tertiary hover:underline flex items-center gap-1">
          <ChevronLeft size={16} /> Return to directory
        </Link>
      </div>
    );
  }

  const { user, submissions, stats } = profile;

  // Streak Calculation
  let currentStreak = 0;
  const uniqueDates = new Set(
    submissions
      .filter((s: any) => s.verdict === 'AC')
      .map((s: any) => new Date(s.createdAt).toDateString())
  );
  
  const checkDate = new Date();
  if (!uniqueDates.has(checkDate.toDateString())) {
    checkDate.setDate(checkDate.getDate() - 1);
  }
  
  while (uniqueDates.has(checkDate.toDateString())) {
    currentStreak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  // Dynamic XP Calculation (Easy = 10 XP, Medium = 20 XP, Hard = 30 XP)
  const xp = (stats.easySolved * 10) + (stats.mediumSolved * 20) + (stats.hardSolved * 30);

  // 365 Days Activity Map Data mapping
  const activityMap = new Map<string, number>();
  submissions.forEach((sub: any) => {
    const dString = new Date(sub.createdAt).toDateString();
    activityMap.set(dString, (activityMap.get(dString) || 0) + 1);
  });

  const getSubmissionsForDay = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return activityMap.get(d.toDateString()) || 0;
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto w-full">
      <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6 relative h-full">
      {/* Back navigation & header */}
      <div className="mb-6 shrink-0">
        <Link 
          to="/super/students" 
          className="inline-flex items-center gap-1 text-sm text-on-surface-variant hover:text-on-surface font-semibold transition-colors mb-4"
        >
          <ChevronLeft size={16} /> Back to Directory
        </Link>
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-tertiary/10 to-transparent p-6 rounded-2xl border border-tertiary/20 ">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-tertiary/20 border border-tertiary/30 flex items-center justify-center text-tertiary font-extrabold text-xl shadow-lg">
              {user.name?.[0]?.toUpperCase() || 'S'}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-on-surface flex items-center gap-2">
                {user.name} <Sparkles size={20} className="text-tertiary" />
              </h1>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mt-1.5 text-sm text-on-surface-variant font-medium">
                <span className="flex items-center gap-1">
                  <Mail size={14} className="text-on-surface-variant/70" /> {user.email}
                </span>
                <span className="hidden sm:inline text-outline-variant">|</span>
                <span className="flex items-center gap-1">
                  <School size={14} className="text-on-surface-variant/70" /> {user.collegeName}
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-tertiary/20 border border-tertiary/40 px-4 py-2 rounded-full shadow-lg text-tertiary">
              <Flame className="animate-pulse" size={20} />
              <span className="font-bold tracking-wide">{currentStreak} DAYS STREAK</span>
            </div>
            <div className="flex items-center gap-2 bg-primary-container border border-primary px-4 py-2 rounded-full shadow-lg text-primary-container">
              <Zap size={18} />
              <span className="font-bold">XP: {xp.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid of stats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8">
        {/* Progress Overview Circular Card */}
        <div className="lg:col-span-4 bg-surface-container-low  border border-outline-variant rounded-2xl p-6 flex flex-col items-center shadow-lg">
          <h2 className="text-lg font-bold self-start mb-6 flex items-center gap-2 text-on-surface">
            <Target className="text-tertiary" size={20} /> Progress Overview
          </h2>
          
          <div className="relative w-44 h-44 flex items-center justify-center mb-6">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" className="stroke-surface-container-high" strokeWidth="8" fill="transparent" />
              <circle 
                cx="50" 
                cy="50" 
                r="42" 
                stroke="url(#progress-gradient)" 
                strokeWidth="8" 
                fill="transparent" 
                strokeDasharray={`${2 * Math.PI * 42}`}
                strokeDashoffset={`${2 * Math.PI * 42 * (1 - (stats.totalSolved || 0) / (stats.totalProblemsCount || 1))}`}
                strokeLinecap="round"
              />
              <defs>
                <linearGradient id="progress-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--color-primary-container, #3b82f6)" />
                  <stop offset="100%" stopColor="var(--color-tertiary, #f59e0b)" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-3xl font-extrabold text-on-surface">{stats.totalSolved}</span>
              <span className="text-xs text-on-surface-variant">Solved</span>
              <span className="text-[10px] text-on-surface-variant/70 mt-0.5">/ {stats.totalProblemsCount}</span>
            </div>
          </div>

          {/* Difficulty breakdown */}
          <div className="w-full space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-green-400 font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-green-400"></span> Easy
                </span>
                <span className="font-mono text-on-surface-variant">{stats.easySolved} <span className="text-xs">/ {stats.easyTotal}</span></span>
              </div>
              <div className="h-2 w-full bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-green-400 rounded-full" style={{ width: `${(stats.easySolved / (stats.easyTotal || 1)) * 100}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-yellow-500 font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-yellow-500"></span> Medium
                </span>
                <span className="font-mono text-on-surface-variant">{stats.mediumSolved} <span className="text-xs">/ {stats.mediumTotal}</span></span>
              </div>
              <div className="h-2 w-full bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-yellow-500 rounded-full" style={{ width: `${(stats.mediumSolved / (stats.mediumTotal || 1)) * 100}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-red-500 font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500"></span> Hard
                </span>
                <span className="font-mono text-on-surface-variant">{stats.hardSolved} <span className="text-xs">/ {stats.hardTotal}</span></span>
              </div>
              <div className="h-2 w-full bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-red-500 rounded-full" style={{ width: `${(stats.hardSolved / (stats.hardTotal || 1)) * 100}%` }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Analytics & Activity Map container */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Quick Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-container-low  border border-outline-variant rounded-2xl p-6 flex flex-col justify-between shadow-lg">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs text-on-surface-variant font-bold uppercase tracking-wider">PROBLEMS SOLVED</span>
                  <h3 className="text-4xl font-extrabold mt-1 text-tertiary">{stats.totalSolved}</h3>
                </div>
                <div className="bg-tertiary/20 border border-tertiary/40 px-3 py-1 rounded-lg text-tertiary text-xs font-extrabold uppercase">
                  {stats.totalSolved >= 50 ? 'Expert' : stats.totalSolved >= 20 ? 'Intermediate' : 'Beginner'}
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 text-sm text-on-surface-variant">
                <Trophy className="text-yellow-500" size={16} />
                <span>Total Submissions: <strong className="text-on-surface">{stats.totalSubmissionsCount}</strong></span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-sm text-on-surface-variant">
                <Activity className="text-green-400" size={16} />
                <span>Solve Accuracy: <strong className="text-on-surface">{stats.totalSubmissionsCount > 0 ? Math.round((submissions.filter((s: any) => s.verdict === 'AC').length / stats.totalSubmissionsCount) * 100) : 0}%</strong></span>
              </div>
            </div>

            <div className="bg-surface-container-low  border border-outline-variant rounded-2xl p-6 flex flex-col justify-between shadow-lg">
              <div>
                <h3 className="font-bold text-lg flex items-center gap-2 text-on-surface"><Code2 className="text-tertiary" /> Language Breakdown</h3>
                <p className="text-sm text-on-surface-variant mt-1">Primary coding languages chosen by this student.</p>
              </div>
              
              <div className="mt-4 space-y-2">
                {Array.from(new Set(submissions.map((s: any) => s.language))).slice(0, 3).map((lang: any) => {
                  const count = submissions.filter((s: any) => s.language === lang).length;
                  const percent = Math.round((count / (submissions.length || 1)) * 100);
                  return (
                    <div key={lang} className="flex justify-between items-center text-sm font-semibold">
                      <span className="text-on-surface-variant">{lang}</span>
                      <span className="text-tertiary">{count} ({percent}%)</span>
                    </div>
                  );
                })}
                {submissions.length === 0 && (
                  <div className="text-xs text-on-surface-variant/70 italic mt-2">No submissions made yet.</div>
                )}
              </div>
            </div>
          </div>

          {/* 365 Days Activity Map */}
          <div className="bg-surface-container-low  border border-outline-variant rounded-2xl p-6 shadow-lg">
            <h3 className="font-bold text-base mb-4 flex items-center gap-2 text-on-surface">
              <Calendar size={18} className="text-tertiary" /> 365 Days Activity Map
            </h3>
            <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-2 scrollbar-thin">
              {Array.from({ length: 53 }).map((_, weekIndex) => (
                <div key={weekIndex} className="flex flex-col gap-1.5">
                  {Array.from({ length: 7 }).map((_, dayIndex) => {
                    const daysAgo = 365 - (weekIndex * 7 + dayIndex);
                    if (daysAgo < 0) return <div key={dayIndex} className="w-3.5 h-3.5" />;
                    
                    const val = getSubmissionsForDay(daysAgo);
                    let color = 'bg-surface-container-high';
                    if (val >= 1 && val <= 2) color = 'bg-tertiary/20';
                    else if (val >= 3 && val <= 4) color = 'bg-tertiary/50';
                    else if (val >= 5 && val <= 6) color = 'bg-tertiary/80';
                    else if (val >= 7) color = 'bg-tertiary';
                    
                    return (
                      <div 
                        key={dayIndex} 
                        className={`w-3.5 h-3.5 rounded-sm ${color} hover:ring-2 hover:ring-white transition-all cursor-pointer`}
                        title={`Contributions: ${val}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 items-center text-xs mt-3 text-on-surface-variant font-medium">
              <span>Less</span>
              <div className="w-2.5 h-2.5 rounded bg-surface-container-high" />
              <div className="w-2.5 h-2.5 rounded bg-tertiary/20" />
              <div className="w-2.5 h-2.5 rounded bg-tertiary/50" />
              <div className="w-2.5 h-2.5 rounded bg-tertiary/80" />
              <div className="w-2.5 h-2.5 rounded bg-tertiary" />
              <span>More</span>
            </div>
          </div>
        </div>
      </div>

      {/* Submissions History Table */}
      <div className="bg-surface-container-low  border border-outline-variant rounded-2xl flex-1 flex flex-col overflow-hidden shadow-lg">
        <div className="p-5 border-b border-outline-variant bg-surface-container flex justify-between items-center">
          <h3 className="font-bold text-base flex items-center gap-2 text-on-surface">
            <Clock className="text-tertiary" size={18} /> Submissions Log
          </h3>
          <span className="text-xs text-on-surface-variant font-medium">{submissions.length} total attempts</span>
        </div>
        
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-surface-container border-b border-outline-variant text-xs font-bold text-on-surface-variant uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Problem Title</th>
                <th className="px-6 py-3.5 font-semibold">Difficulty</th>
                <th className="px-6 py-3.5 font-semibold">Language</th>
                <th className="px-6 py-3.5 font-semibold">Verdict</th>
                <th className="px-6 py-3.5 font-semibold">Runtime / Memory</th>
                <th className="px-6 py-3.5 font-semibold">Submitted At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {submissions.map((sub: any) => (
                <tr key={sub.id} className="hover:bg-surface-variant transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-semibold text-on-surface">{sub.problem?.title || 'Unknown Problem'}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      sub.problem?.difficulty === 'EASY' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                      sub.problem?.difficulty === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                      'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                      {sub.problem?.difficulty || 'EASY'}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs text-on-surface-variant">
                    {sub.language}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1 font-bold text-xs ${
                      sub.verdict === 'AC' ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {sub.verdict === 'AC' ? <CheckCircle2 size={14} /> : null}
                      {sub.verdict}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs font-mono text-on-surface-variant">
                    {sub.runtimeMs !== null ? `${sub.runtimeMs} ms` : '--'} / {sub.memoryKb !== null ? `${Math.round(sub.memoryKb / 1024)} MB` : '--'}
                  </td>
                  <td className="px-6 py-4 text-xs text-on-surface-variant">
                    {new Date(sub.createdAt).toLocaleString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </td>
                </tr>
              ))}
              {submissions.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-on-surface-variant font-semibold italic">
                    No submissions logged for this student.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      </div>
    </div>
  );
}

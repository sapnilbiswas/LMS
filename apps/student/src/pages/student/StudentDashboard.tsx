import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../api/axios';
import { 
  Flame, 
  Trophy, 
  CheckCircle2, 
  Target, 
  TrendingUp, 
  Code2, 
  Calendar, 
  ArrowRight, 
  Clock, 
  Sparkles,
  Zap,
  GraduationCap
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Loader } from '../../components/ui/Loader';

export function StudentDashboard() {
  const { user } = useAuth();
  const [joinCode, setJoinCode] = useState('');
  const [stats, setStats] = useState<any>(null);
  const [contests, setContests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;

    async function fetchData() {
      try {
        const [statsRes, contestsRes] = await Promise.all([
          api.get('/student/dashboard'),
          api.get('/contests')
        ]);
        
        setStats(statsRes.data);
        const contestsArray = Array.isArray(contestsRes.data) ? contestsRes.data : (contestsRes.data?.data || []);
        setContests(contestsArray);
      } catch (err) {
        console.error('Dashboard error:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [stats]);

  const handleJoinClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode) return;
    try {
      await api.post('/classrooms/join', { inviteCode: joinCode });
      alert(`Successfully enrolled in classroom!`);
      setJoinCode('');
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to join classroom');
    }
  };

  // Dynamic XP Calculation
  const xp = stats ? (stats.easySolved * 10) + (stats.mediumSolved * 20) + (stats.hardSolved * 30) : 0;

  const getSubmissionsForDay = (daysAgo: number) => {
    if (!stats || !stats.activityMap) return 0;
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return stats.activityMap[d.toDateString()] || 0;
  };

  // Active Contests
  const joinedContestsCount = contests.filter(c => c.isRegistered).length;
  const now = new Date();
  const activeContests = contests.filter(c => new Date(c.endTime) > now);

  if (loading) {
    // Premium Skeleton Loading Shell
    return (
      <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
        <div className="p-8 max-w-7xl mx-auto w-full flex flex-col gap-8">
          {/* Header Skeleton */}
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-surface-container-low p-6 rounded-2xl border border-outline-variant shadow-sm h-[120px]">
            <div className="flex flex-col gap-3 w-1/2">
              <div className="h-8 bg-surface-container-highest rounded-md w-2/3 animate-pulse"></div>
              <div className="h-4 bg-surface-container-highest rounded-md w-1/2 animate-pulse"></div>
            </div>
            <div className="h-10 bg-surface-container-highest rounded-full w-40 animate-pulse"></div>
          </header>

          {/* Stats Grid Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-[140px] bg-surface-container-low rounded-2xl border border-outline-variant animate-pulse flex flex-col p-5 gap-4">
                <div className="flex justify-between items-center">
                  <div className="h-5 bg-surface-container-highest rounded w-20"></div>
                  <div className="w-10 h-10 bg-surface-container-highest rounded-xl"></div>
                </div>
                <div className="h-8 bg-surface-container-highest rounded w-16"></div>
              </div>
            ))}
          </div>

          {/* Activity & Contests Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 h-[300px] bg-surface-container-low rounded-2xl border border-outline-variant animate-pulse"></div>
            <div className="h-[300px] bg-surface-container-low rounded-2xl border border-outline-variant animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background w-full h-full p-8">
        <div className="bg-error/10 border border-error p-8 rounded-2xl text-center max-w-md">
          <h2 className="text-xl font-bold text-error mb-2">Could not load dashboard</h2>
          <p className="text-on-surface-variant text-sm">There was a problem communicating with the server. Please check your connection and try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full">
      <div className="p-8 max-w-7xl mx-auto w-full flex flex-col gap-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-surface-container-highest to-transparent p-6 rounded-2xl border border-primary shadow-sm">
          <div className="flex flex-col">
            <h1 className="text-3xl font-extrabold flex items-center gap-2 tracking-tight text-on-surface">
              Welcome back, <span className="text-primary">{user?.name || 'Developer'}</span> <Sparkles className="text-tertiary" size={24} />
            </h1>
            <p className="text-on-surface-variant mt-1 font-medium">Ready to boost your ratings and conquer today's challenges?</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-surface-container-highest border border-tertiary px-4 py-2 rounded-full shadow-sm transition-transform hover:scale-105">
              <Flame className="text-tertiary animate-pulse" size={20} />
              <span className="font-bold tracking-wide text-tertiary">{stats.currentStreak} DAYS STREAK</span>
            </div>
            <div className="flex items-center gap-2 bg-surface-container-highest border border-primary px-4 py-2 rounded-full shadow-sm">
              <Zap className="text-primary" size={18} />
              <span className="font-bold text-primary">XP: {xp.toLocaleString()}</span>
            </div>
          </div>
        </header>

        {/* LeetCode stats grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Solved Stats Circular Progress Card */}
          <div className="lg:col-span-4 bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col items-center shadow-sm">
            <h2 className="text-lg font-bold self-start mb-6 flex items-center gap-2 text-on-surface">
              <Target className="text-primary" size={20} /> Progress Overview
            </h2>
            
            <div className="relative w-44 h-44 flex items-center justify-center mb-6">
              {/* Circular SVG Progress */}
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                {(() => {
                  const circ = 2 * Math.PI * 42;
                  const total = stats.grandTotalProblems > 0 ? stats.grandTotalProblems : 1;
                  
                  const gap = 12; 
                  const activeSections = [stats.totalEasyCount, stats.totalMediumCount, stats.totalHardCount].filter(c => c > 0).length;
                  const totalGaps = Math.max(0, activeSections) * gap;
                  const availableCirc = Math.max(0, circ - totalGaps);
                  
                  const easyBgL = stats.totalEasyCount > 0 ? (stats.totalEasyCount / total) * availableCirc : 0;
                  const medBgL = stats.totalMediumCount > 0 ? (stats.totalMediumCount / total) * availableCirc : 0;
                  const hardBgL = stats.totalHardCount > 0 ? (stats.totalHardCount / total) * availableCirc : 0;
                  
                  const easyL = stats.totalEasyCount > 0 ? (stats.easySolved / stats.totalEasyCount) * easyBgL : 0;
                  const medL = stats.totalMediumCount > 0 ? (stats.mediumSolved / stats.totalMediumCount) * medBgL : 0;
                  const hardL = stats.totalHardCount > 0 ? (stats.hardSolved / stats.totalHardCount) * hardBgL : 0;
                  
                  let currentOffset = 0;
                  const easyOffset = currentOffset;
                  if (easyBgL > 0) currentOffset -= (easyBgL + gap);
                  const medOffset = currentOffset;
                  if (medBgL > 0) currentOffset -= (medBgL + gap);
                  const hardOffset = currentOffset;
                  
                  return (
                    <>
                      {/* Background Arcs */}
                      {easyBgL > 0 && <circle cx="50" cy="50" r="42" stroke="#22c55e" opacity="0.15" strokeWidth="2" fill="transparent" strokeDasharray={`${easyBgL} ${circ}`} strokeDashoffset={easyOffset} strokeLinecap="round" />}
                      {medBgL > 0 && <circle cx="50" cy="50" r="42" stroke="#eab308" opacity="0.15" strokeWidth="2" fill="transparent" strokeDasharray={`${medBgL} ${circ}`} strokeDashoffset={medOffset} strokeLinecap="round" />}
                      {hardBgL > 0 && <circle cx="50" cy="50" r="42" stroke="#ef4444" opacity="0.15" strokeWidth="2" fill="transparent" strokeDasharray={`${hardBgL} ${circ}`} strokeDashoffset={hardOffset} strokeLinecap="round" />}
                      
                      {/* Foreground Arcs */}
                      {easyL > 0 && <circle cx="50" cy="50" r="42" stroke="#22c55e" strokeWidth="4" fill="transparent" strokeDasharray={`${easyL} ${circ}`} strokeDashoffset={easyOffset} strokeLinecap="round" />}
                      {medL > 0 && <circle cx="50" cy="50" r="42" stroke="#eab308" strokeWidth="4" fill="transparent" strokeDasharray={`${medL} ${circ}`} strokeDashoffset={medOffset} strokeLinecap="round" />}
                      {hardL > 0 && <circle cx="50" cy="50" r="42" stroke="#ef4444" strokeWidth="4" fill="transparent" strokeDasharray={`${hardL} ${circ}`} strokeDashoffset={hardOffset} strokeLinecap="round" />}
                    </>
                  );
                })()}
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-3xl font-extrabold text-on-surface">{stats.totalSolved}</span>
                <span className="text-xs text-on-surface-variant font-bold uppercase tracking-widest">Solved</span>
                <span className="text-[10px] text-outline mt-0.5">/ {stats.grandTotalProblems}</span>
              </div>
            </div>

            {/* Difficulty breakdown */}
            <div className="w-full space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-green-600 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-green-500"></span> Easy
                  </span>
                  <span className="font-mono text-on-surface-variant">{stats.easySolved} <span className="text-xs">/ {stats.totalEasyCount}</span></span>
                </div>
                <div className="h-2 w-full bg-surface-container-high rounded-full overflow-hidden">
                  <div className="h-full bg-green-500 rounded-full" style={{ width: `${(stats.easySolved / (stats.totalEasyCount || 1)) * 100}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-yellow-600 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-yellow-500"></span> Medium
                  </span>
                  <span className="font-mono text-on-surface-variant">{stats.mediumSolved} <span className="text-xs">/ {stats.totalMediumCount}</span></span>
                </div>
                <div className="h-2 w-full bg-surface-container-high rounded-full overflow-hidden">
                  <div className="h-full bg-yellow-500 rounded-full" style={{ width: `${(stats.mediumSolved / (stats.totalMediumCount || 1)) * 100}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-red-600 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-red-500"></span> Hard
                  </span>
                  <span className="font-mono text-on-surface-variant">{stats.hardSolved} <span className="text-xs">/ {stats.totalHardCount}</span></span>
                </div>
                <div className="h-2 w-full bg-surface-container-high rounded-full overflow-hidden">
                  <div className="h-full bg-red-500 rounded-full" style={{ width: `${(stats.hardSolved / (stats.totalHardCount || 1)) * 100}%` }}></div>
                </div>
              </div>
            </div>
          </div>

          {/* Performance & Activities Grid */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Contest Performance Card */}
              <div className="bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col justify-between shadow-sm hover:border-primary transition-colors">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs text-on-surface-variant font-bold uppercase tracking-wider">PROBLEMS SOLVED</span>
                    <h3 className="text-4xl font-extrabold mt-1 text-primary">{stats.totalSolved}</h3>
                  </div>
                  <div className="bg-surface-container-highest border border-primary px-3 py-1 rounded text-primary text-xs font-extrabold uppercase">
                    {stats.totalSolved >= 50 ? 'Expert' : stats.totalSolved >= 20 ? 'Intermediate' : 'Beginner'}
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 text-sm text-on-surface-variant font-medium">
                  <Trophy className="text-yellow-600" size={16} />
                  <span>Contests Joined: <strong className="text-on-surface">{stats.contestsJoined}</strong></span>
                </div>
                <div className="mt-2 flex items-center gap-2 text-sm text-on-surface-variant font-medium">
                  <TrendingUp className="text-green-600" size={16} />
                  <span>Total Submissions: <strong className="text-on-surface">{stats.totalSubmissions}</strong></span>
                </div>
              </div>

              {/* Classroom Code Card */}
              <div className="bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col justify-between shadow-sm hover:border-primary-container transition-colors">
                <div>
                  <h3 className="font-bold text-lg flex items-center gap-2 text-on-surface"><GraduationCap className="text-primary" /> Classroom Sync</h3>
                  <p className="text-sm text-on-surface-variant mt-1 leading-snug">Enroll in private classrooms assigned by your college instructors.</p>
                </div>
                
                <form onSubmit={handleJoinClassroom} className="mt-6 flex gap-2 w-full">
                  <input 
                    type="text" 
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="ENTER INVITE CODE"
                    className="flex-1 bg-surface-container-low border border-outline-variant rounded-xl px-4 py-2 text-on-surface font-mono text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary uppercase shadow-inner"
                  />
                  <button type="submit" className="bg-primary hover:bg-surface-container-highest text-on-primary px-5 py-2 rounded-xl font-bold transition-all shadow-md active:scale-95">
                    Sync
                  </button>
                </form>
              </div>
            </div>

            {/* LeetCode Solved Contribution Map */}
            <div className="bg-surface border border-outline-variant rounded-2xl p-6 shadow-sm overflow-hidden flex flex-col items-center sm:items-start">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full mb-4 gap-2 pr-4">
                <h3 className="font-bold text-lg flex items-center gap-2 text-on-surface">
                  <Calendar className="text-tertiary" /> 365 Days Activity Map
                </h3>
                <span className="text-sm text-on-surface-variant font-medium">
                  {Object.values(stats?.activityMap || {}).reduce((a: any, b: any) => a + b, 0)} submissions in the past year
                </span>
              </div>
              
              <div className="w-full overflow-x-auto pb-2 scrollbar-thin" ref={scrollRef}>
                <div className="min-w-max pr-2">
                  {/* Month Labels */}
                  <div className="flex gap-[6px] mb-1 ml-[32px]">
                    {Array.from({ length: 53 }).map((_, w) => {
                      const todayDayOfWeek = new Date().getDay();
                      // Use Wednesday (3) as the representative day of the week for month checks
                      const daysAgo = (52 - w) * 7 + (todayDayOfWeek - 3);
                      const d = new Date();
                      d.setDate(d.getDate() - daysAgo);
                      
                      const prevWeekDaysAgo = (52 - (w - 1)) * 7 + (todayDayOfWeek - 3);
                      const prevD = new Date();
                      prevD.setDate(prevD.getDate() - prevWeekDaysAgo);
                      
                      // Show month label if it's the first column or if the month changed from the previous week
                      const isNewMonth = w === 0 || d.getMonth() !== prevD.getMonth();
                      
                      return (
                        <div key={w} className="w-3 text-[10px] text-on-surface-variant font-medium overflow-visible whitespace-nowrap">
                          {isNewMonth ? d.toLocaleString('default', { month: 'short' }) : ''}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex gap-[6px]">
                    {/* Day Labels */}
                    <div className="flex flex-col gap-[6px] text-[10px] text-on-surface-variant font-medium pr-2">
                      {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((day, i) => (
                        <div key={i} className="h-3 flex items-center justify-end leading-none w-6">{day}</div>
                      ))}
                    </div>

                    {/* Grid */}
                    {Array.from({ length: 53 }).map((_, weekIndex) => (
                      <div key={weekIndex} className="flex flex-col gap-[6px]">
                        {Array.from({ length: 7 }).map((_, dayIndex) => {
                          const todayDayOfWeek = new Date().getDay();
                          const daysAgo = (52 - weekIndex) * 7 + (todayDayOfWeek - dayIndex);
                          if (daysAgo < 0 || daysAgo >= 365) return <div key={dayIndex} className="w-3 h-3" />;
                          
                          const val = getSubmissionsForDay(daysAgo);
                          let color = 'bg-surface-container-high';
                          if (val >= 1 && val <= 2) color = 'bg-green-300 dark:bg-green-900';
                          else if (val >= 3 && val <= 5) color = 'bg-green-400 dark:bg-green-700';
                          else if (val >= 6 && val <= 9) color = 'bg-green-500 dark:bg-green-500';
                          else if (val >= 10) color = 'bg-green-700 dark:bg-green-400';
                          
                          const d = new Date();
                          d.setDate(d.getDate() - daysAgo);
                          return (
                            <div 
                              key={dayIndex} 
                              className={`w-3 h-3 rounded-[2px] ${color} hover:ring-2 hover:ring-outline transition-all cursor-pointer`}
                              title={`${val} submissions on ${d.toDateString()}`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end w-full gap-2 items-center text-xs mt-3 text-on-surface-variant font-medium min-w-max pr-4">
                <span>Less</span>
                <div className="w-3 h-3 rounded-[2px] bg-surface-container-high" />
                <div className="w-3 h-3 rounded-[2px] bg-green-300 dark:bg-green-900" />
                <div className="w-3 h-3 rounded-[2px] bg-green-400 dark:bg-green-700" />
                <div className="w-3 h-3 rounded-[2px] bg-green-500 dark:bg-green-500" />
                <div className="w-3 h-3 rounded-[2px] bg-green-700 dark:bg-green-400" />
                <span>More</span>
              </div>
            </div>

            {/* Recent AC List (LeetCode Style) */}
            <div className="bg-surface border border-outline-variant rounded-2xl p-6 shadow-sm">
              <h3 className="font-bold text-lg mb-4 text-on-surface">Recent AC</h3>
              {stats?.recentACs && stats.recentACs.length > 0 ? (
                <div className="flex flex-col">
                  {stats.recentACs.map((sub: any, idx: number) => {
                    const diff = Date.now() - new Date(sub.createdAt).getTime();
                    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                    const hours = Math.floor(diff / (1000 * 60 * 60));
                    const minutes = Math.floor(diff / (1000 * 60));
                    
                    let timeAgoStr = 'Just now';
                    if (days > 0) timeAgoStr = `${days} day${days > 1 ? 's' : ''} ago`;
                    else if (hours > 0) timeAgoStr = `${hours} hour${hours > 1 ? 's' : ''} ago`;
                    else if (minutes > 0) timeAgoStr = `${minutes} minute${minutes > 1 ? 's' : ''} ago`;

                    return (
                      <Link
                        key={sub.id}
                        to={`/app/practice/${sub.problem.id}`}
                        className={`flex items-center justify-between py-3 px-2 hover:bg-surface-container-low transition-colors ${idx !== stats.recentACs.length - 1 ? 'border-b border-outline-variant/50' : ''}`}
                      >
                        <span className="font-semibold text-sm text-on-surface hover:text-primary transition-colors">
                          {sub.problem.title}
                        </span>
                        <span className="text-xs text-on-surface-variant">
                          {timeAgoStr}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-6 text-sm text-on-surface-variant">
                  No recent successful submissions.
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Bottom Contest & Quick actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4">
          {/* Ongoing / Next Contests */}
          <div className="bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col justify-between shadow-sm">
            <h3 className="font-bold text-lg flex items-center gap-2 mb-4 text-on-surface">
              <Clock className="text-tertiary" /> Coding Contests Arena
            </h3>
            {activeContests.length > 0 ? (
              <div className="space-y-4 flex-1">
                {activeContests.map((contest: any) => {
                  const isLive = new Date(contest.startTime) <= now && new Date(contest.endTime) > now;
                  return (
                    <div 
                      key={contest.id} 
                      className="group flex justify-between items-center p-5 bg-surface-container-lowest hover:bg-surface-container-low rounded-2xl border border-outline-variant hover:border-primary/50 transition-all duration-300 shadow-sm hover:shadow-md relative overflow-hidden"
                    >
                      {/* Subtle background glow for live contests */}
                      {isLive && (
                        <div className="absolute -left-10 -top-10 w-32 h-32 bg-error/10 rounded-full blur-2xl opacity-60 pointer-events-none" />
                      )}
                      
                      <div className="relative z-10 flex flex-col gap-1.5">
                        <h4 className="font-extrabold text-lg text-on-surface tracking-tight group-hover:text-primary transition-colors">
                          {contest.title}
                        </h4>
                        <div className="flex items-center gap-3">
                          <span className={`flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider ${
                            isLive 
                              ? 'bg-error/10 text-error border border-error/20 animate-pulse' 
                              : 'bg-primary/10 text-primary border border-primary/20'
                          }`}>
                            {isLive && <span className="w-1.5 h-1.5 rounded-full bg-error" />}
                            {isLive ? 'LIVE NOW' : 'UPCOMING'}
                          </span>
                          
                          <span className="text-xs text-on-surface-variant font-medium flex items-center gap-1">
                            <Clock size={12} />
                            {isLive ? 'Ends soon' : new Date(contest.startTime).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      {contest.isSubmitted || contest.isTerminated ? (
                        <Link 
                          to={`/app/contests/${contest.id}/leaderboard`}
                          className="relative z-10 flex items-center gap-2 text-sm bg-surface-variant hover:bg-surface-container-high text-on-surface font-bold px-5 py-2.5 rounded-xl transition-all duration-300 shadow-sm active:scale-95"
                        >
                          Results <Trophy size={16} className="group-hover:translate-x-1 transition-transform" />
                        </Link>
                      ) : (
                        <Link 
                          to={`/app/contests/${contest.id}/arena`}
                          className="relative z-10 flex items-center gap-2 text-sm bg-primary hover:bg-primary/90 text-on-primary font-bold px-5 py-2.5 rounded-xl transition-all duration-300 shadow-sm active:scale-95 hover:shadow-primary/20 hover:shadow-lg"
                        >
                          Enter <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex-1 py-8 flex flex-col items-center justify-center text-center border border-dashed border-outline-variant rounded-xl bg-surface-container-lowest">
                <Sparkles className="text-outline mb-2" size={32} />
                <p className="text-on-surface-variant font-medium">No live contests at the moment</p>
                <Link to="/app/contests" className="text-primary hover:underline text-sm font-bold mt-2 flex items-center gap-1">
                  View Full Schedule <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </div>

          {/* Practice Hub Quick Links */}
          <div className="bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col justify-between shadow-sm">
            <div>
              <h3 className="font-bold text-lg flex items-center gap-2 mb-2 text-on-surface">
                <Code2 className="text-primary" /> Practice & Submissions Hub
              </h3>
              <p className="text-sm text-on-surface-variant">Unlock your potential by solving our curated problems bank, reviewing test cases, and viewing details of past submissions.</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mt-6">
              <Link 
                to="/app/practice" 
                className="flex flex-col items-center gap-2 p-4 bg-surface-container-low border border-outline-variant rounded-xl hover:bg-surface-container-highest hover:border-primary transition-all text-center group shadow-sm"
              >
                <Code2 className="text-primary group-hover:scale-110 transition-transform" size={24} />
                <span className="font-bold text-sm text-on-surface">LeetCode Practice</span>
              </Link>
              <Link 
                to="/app/submissions" 
                className="flex flex-col items-center gap-2 p-4 bg-surface-container-low border border-outline-variant rounded-xl hover:bg-surface-container-highest hover:border-tertiary transition-all text-center group shadow-sm"
              >
                <CheckCircle2 className="text-tertiary group-hover:scale-110 transition-transform" size={24} />
                <span className="font-bold text-sm text-on-surface">Past Submissions</span>
              </Link>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

// Add simple hashCode function to string prototype for coloring
declare global {
  interface String {
    hashCode(): number;
  }
}
if (!String.prototype.hashCode) {
  String.prototype.hashCode = function() {
    let hash = 0;
    for (let i = 0; i < this.length; i++) {
      const char = this.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0;
    }
    return hash;
  };
}

import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { 
  Users, 
  BookOpen, 
  Trophy, 
  GraduationCap, 
  TrendingUp, 
  Activity, 
  CheckCircle2, 
  XCircle, 
  ArrowRight,
  Sparkles,
  Terminal,
  Calendar
} from 'lucide-react';
import { Loader } from '../../components/ui/Loader';
import { useAuth } from '../../contexts/AuthContext';
import { Link } from 'react-router-dom';

export function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    activeStudents: 0,
    totalProblems: 0,
    upcomingContests: 0,
    activeClassrooms: 0
  });
  const [liveSubmissions, setLiveSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAdminDashboard() {
      try {
        const res = await api.get('/admin/analytics');
        const data = res.data;

        setStats(data.stats);
        setLiveSubmissions(data.liveSubmissions);

      } catch (err) {
        console.error('Failed to load admin stats', err);
      } finally {
        setLoading(false);
      }
    }

    loadAdminDashboard();
  }, []);
  if (loading) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-y-auto w-full">
        <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-8">
          <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-surface-container-highest to-transparent p-6 rounded-2xl border border-primary shadow-sm animate-pulse">
            <div>
              <div className="h-8 w-64 bg-surface-container-highest rounded mb-3"></div>
              <div className="h-4 w-96 bg-surface-container-highest rounded max-w-full"></div>
            </div>
            <div className="h-8 w-40 bg-surface-container-highest rounded-full"></div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-surface border border-outline-variant rounded-2xl p-6 flex justify-between h-32">
                <div className="flex flex-col justify-between">
                  <div className="h-3 w-24 bg-surface-container-highest rounded"></div>
                  <div className="h-10 w-16 bg-surface-container-highest rounded mt-2"></div>
                </div>
                <div className="h-12 w-12 bg-surface-container-highest rounded-xl"></div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
            <div className="lg:col-span-6 bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col justify-between h-[450px]">
              <div>
                <div className="h-6 w-48 bg-surface-container-highest rounded mb-2"></div>
                <div className="h-4 w-64 bg-surface-container-highest rounded"></div>
              </div>
              <div className="flex-1 flex items-end justify-between gap-4 px-4 py-8">
                {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-2">
                    <div className="w-full max-w-[40px] bg-surface-container-highest rounded-t-xl" style={{ height: `${Math.random() * 60 + 20}%` }}></div>
                    <div className="h-3 w-8 bg-surface-container-highest rounded"></div>
                  </div>
                ))}
              </div>
              <div className="border-t border-outline-variant pt-4 flex items-center">
                <div className="h-4 w-40 bg-surface-container-highest rounded"></div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col justify-between h-[450px]">
              <div>
                <div className="h-6 w-48 bg-surface-container-highest rounded mb-2"></div>
                <div className="h-4 w-64 bg-surface-container-highest rounded"></div>
              </div>
              <div className="flex-1 overflow-hidden space-y-3 py-4 pr-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex justify-between items-center p-4 bg-surface border border-outline-variant rounded-2xl">
                    <div className="flex flex-col gap-2">
                      <div className="h-4 w-32 bg-surface-container-highest rounded"></div>
                      <div className="h-3 w-24 bg-surface-container-highest rounded"></div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <div className="h-5 w-20 bg-surface-container-highest rounded-full"></div>
                      <div className="h-3 w-16 bg-surface-container-highest rounded"></div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t border-outline-variant pt-4">
                <div className="h-12 w-full bg-surface-container-highest rounded-xl"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }





  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto w-full">
      <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-8">
        
        {/* Welcome Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-surface-container-highest to-transparent p-6 rounded-2xl border border-primary shadow-sm">
          <div>
            <h1 className="text-3xl font-extrabold flex items-center gap-3 text-on-surface">
              Control Center <Sparkles className="text-primary" size={28} />
            </h1>
            <p className="text-on-surface-variant mt-2 font-body-md">Welcome back, Administrator <strong className="text-primary">{user?.name}</strong>. Here is the system pulse for your college.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold bg-surface-container-highest text-primary border border-primary px-4 py-2 rounded-full uppercase tracking-wider shadow-sm">
              College Tenant Active
            </span>
          </div>
        </header>

        {/* Dynamic Metric counters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: 'Enrolled Students', value: stats.activeStudents, icon: Users, color: 'text-primary' },
            { label: 'Bank Problems', value: stats.totalProblems, icon: BookOpen, color: 'text-tertiary' },
            { label: 'Institution Contests', value: stats.upcomingContests, icon: Trophy, color: 'text-yellow-500' },
          ].map((stat, i) => (
            <div key={i} className="bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col justify-between shadow-sm hover:border-primary transition-colors">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs text-on-surface-variant font-bold uppercase tracking-wider">{stat.label}</span>
                  <h3 className="text-4xl font-extrabold mt-1 text-primary">{stat.value}</h3>
                </div>
                <div className="bg-surface-container-highest border border-outline-variant p-3 rounded-xl shadow-sm">
                  <stat.icon size={24} className={stat.color} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Live System Activity Mapping */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left panel: Daily evaluation map */}
          <div className="lg:col-span-6 bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col justify-between h-[450px] shadow-sm relative overflow-hidden">
            
            
            <div className="relative z-10">
              <h2 className="text-xl font-bold flex items-center gap-2 mb-1 text-on-surface">
                <Activity className="text-primary" /> Evaluation Volume
              </h2>
              <p className="text-sm text-on-surface-variant">Total code submissions evaluated successfully over the past week.</p>
            </div>
            
            {/* Custom high fidelity chart */}
            <div className="flex-1 flex items-end justify-between gap-4 px-4 py-8 relative z-10">
              {(() => {
                const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
                const dayMap: Record<string,number> = {};
                days.forEach(d => dayMap[d] = 0);
                liveSubmissions.forEach((sub: any) => {
                  const d = new Date(sub.ago || sub.createdAt);
                  if (!isNaN(d.getTime())) {
                    const dayName = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()];
                    if (dayMap[dayName] !== undefined) dayMap[dayName]++;
                  }
                });
                const maxCount = Math.max(...Object.values(dayMap), 1);
                return days.map((day, index) => {
                  const count = dayMap[day];
                  const heightPct = Math.max((count / maxCount) * 100, 5);
                  return (
                    <div key={index} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group/bar">
                      <span className="text-xs font-mono text-on-surface-variant font-bold opacity-0 group-hover/bar:opacity-100 transition-opacity duration-200">{count}</span>
                      <div className={`w-full max-w-[40px] bg-gradient-to-t from-surface-container-highest to-primary-container rounded-t-xl group-hover/bar:from-primary group-hover/bar:to-primary-container transition-all duration-300 shadow-lg shadow-sm`} style={{ height: `${heightPct}%` }} />
                      <span className="text-xs font-bold text-on-surface-variant mt-2">{day}</span>
                    </div>
                  );
                });
              })()}
            </div>

            <div className="border-t border-outline-variant pt-4 flex justify-between items-center text-sm text-on-surface-variant relative z-10">
              <span className="flex items-center gap-2">
                <Calendar size={16} className="text-primary" /> Recent Submissions: <strong className="text-on-surface">{liveSubmissions.length}</strong>
              </span>
            </div>
          </div>
          
          {/* Right panel: Recent Live Feed */}
          <div className="lg:col-span-6 bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col justify-between h-[450px] shadow-sm relative overflow-hidden">
            
            
            <div className="relative z-10">
              <h2 className="text-xl font-bold flex items-center gap-2 mb-1 text-on-surface">
                <Terminal className="text-tertiary" /> Live Activity Feed
              </h2>
              <p className="text-sm text-on-surface-variant">Real-time code evaluation verdicts inside your institution.</p>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 py-4 pr-2 scrollbar-thin relative z-10">
              {liveSubmissions.map((sub) => (
                <div key={sub.id} className="flex justify-between items-center p-4 bg-surface border border-outline-variant rounded-2xl hover:bg-surface-container-low transition-all group/item hover:border-primary shadow-sm">
                  <div className="flex flex-col gap-1.5">
                    <span className="font-bold text-on-surface text-sm group-hover/item:text-primary transition-colors">{sub.student}</span>
                    <div className="flex items-center gap-2 text-on-surface-variant font-mono text-[11px]">
                      <span className="bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-md font-bold">{sub.problem}</span>
                      <span>•</span>
                      <span>{sub.lang}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className={`inline-flex items-center gap-1.5 font-bold px-3 py-1 rounded-full text-[10px] uppercase tracking-wider ${
                      sub.verdict === 'AC' ? 'bg-green-500/10 text-green-600 border border-green-500/20 shadow-[0_0_10px_rgba(34,197,94,0.1)]' : 
                      'bg-red-500/10 text-red-600 border border-red-500/20'
                    }`}>
                      {sub.verdict === 'AC' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                      {sub.verdict}
                    </span>
                    <span className="text-[10px] text-on-surface-variant font-medium">{sub.ago}</span>
                  </div>
                </div>
              ))}
              {liveSubmissions.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-on-surface-variant gap-2 opacity-60">
                  <Terminal size={32} />
                  <p className="text-sm">No recent submissions</p>
                </div>
              )}
            </div>

            <div className="border-t border-outline-variant pt-4 relative z-10">
              <Link to="/admin/problems" className="w-full py-3 bg-primary text-on-primary rounded-xl text-center font-bold text-sm flex justify-center items-center gap-2 transition-all shadow-sm hover:bg-primary-container hover:text-primary hover:-translate-y-0.5">
                Access Problems Bank <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}


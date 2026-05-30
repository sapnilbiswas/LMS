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

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-[#0a0f1d] w-full text-white grid-bg">
      <div className="p-8 max-w-7xl mx-auto w-full flex flex-col gap-8">
        
        {/* Welcome Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-primary/10 to-transparent p-6 rounded-2xl border border-primary/20 backdrop-blur-xl">
          <div>
            <h1 className="text-3xl font-extrabold flex items-center gap-2 tracking-tight">
              Control Center <Sparkles className="text-primary-container" size={24} />
            </h1>
            <p className="text-gray-400 mt-1 font-medium">Welcome back, Administrator <strong className="text-white">{user?.name}</strong>. Here is the system pulse for your college.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold bg-[#1e293b] border border-[#334155] px-4 py-2 rounded-full uppercase tracking-wider text-gray-300">
              College Tenant Active
            </span>
          </div>
        </header>

        {/* Dynamic Metric counters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: 'Enrolled Students', value: stats.activeStudents, icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
            { label: 'Bank Problems', value: stats.totalProblems, icon: BookOpen, color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' },
            { label: 'Institution Contests', value: stats.upcomingContests, icon: Trophy, color: 'text-yellow-500', bg: 'bg-yellow-500/10 border-yellow-500/20' },
          ].map((stat, i) => (
            <div key={i} className={`bg-[#111827]/80 backdrop-blur-md border p-6 rounded-2xl flex items-center gap-4 ${stat.bg}`}>
              <div className={`p-4 rounded-xl bg-gray-900 border border-gray-800`}>
                <stat.icon size={26} className={stat.color} />
              </div>
              <div>
                <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">{stat.label}</p>
                <h3 className="text-3xl font-black text-white mt-1">{stat.value}</h3>
              </div>
            </div>
          ))}
        </div>

        {/* Live System Activity Mapping */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left panel: Daily evaluation map */}
          <div className="lg:col-span-6 bg-[#111827]/80 backdrop-blur-md border border-[#2d3748] rounded-2xl p-6 flex flex-col justify-between h-[450px]">
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2 mb-1">
                <Activity className="text-primary-container" /> Evaluation Volume
              </h2>
              <p className="text-xs text-gray-400">Total code submissions evaluated successfully over the past week.</p>
            </div>
            
            {/* Custom high fidelity chart */}
            <div className="flex-1 flex items-end justify-between gap-4 px-4 py-8">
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
                    <div key={index} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                      <span className="text-[10px] font-mono text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity duration-200">{count}</span>
                      <div className={`w-full bg-gradient-to-t from-primary/60 to-primary-container rounded-t-lg group-hover:from-primary group-hover:to-primary-container transition-all duration-300 shadow-md shadow-primary/10`} style={{ height: `${heightPct}%` }} />
                      <span className="text-xs font-semibold text-gray-400 mt-1">{day}</span>
                    </div>
                  );
                });
              })()}
            </div>

            <div className="border-t border-[#2d3748] pt-4 flex justify-between items-center text-xs text-gray-400">
              <span className="flex items-center gap-1.5">
                <Calendar size={14} className="text-primary-container" /> Recent Submissions: <strong>{liveSubmissions.length}</strong>
              </span>
            </div>
          </div>
          
          {/* Right panel: Recent Live Feed */}
          <div className="lg:col-span-6 bg-[#111827]/80 backdrop-blur-md border border-[#2d3748] rounded-2xl p-6 flex flex-col justify-between h-[450px]">
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2 mb-1">
                <Terminal className="text-tertiary" /> Live Activity Feed
              </h2>
              <p className="text-xs text-gray-400">Real-time code evaluation verdicts inside your institution.</p>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 py-4 pr-1 scrollbar-thin">
              {liveSubmissions.map((sub) => (
                <div key={sub.id} className="flex justify-between items-center p-3.5 bg-[#1f2937]/30 border border-[#2d3748]/50 rounded-xl hover:bg-gray-800/40 transition-all text-xs">
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-white text-sm">{sub.student}</span>
                    <div className="flex items-center gap-2 text-gray-400 font-mono text-[10px]">
                      <span>{sub.problem}</span>
                      <span>•</span>
                      <span>{sub.lang}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={`inline-flex items-center gap-1 font-extrabold px-2.5 py-0.5 rounded-full ${
                      sub.verdict === 'AC' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 
                      'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                      {sub.verdict === 'AC' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                      {sub.verdict}
                    </span>
                    <span className="text-[10px] text-gray-500">{sub.ago}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-[#2d3748] pt-4">
              <Link to="/admin/problems" className="w-full py-2.5 bg-[#1e293b] hover:bg-[#2d3748] border border-[#334155] rounded-xl text-center font-bold text-xs flex justify-center items-center gap-1.5 transition-all text-white">
                Access Problems Bank <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}


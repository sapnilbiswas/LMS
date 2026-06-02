import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Users, Building2, Globe, Activity, Code2, Trophy } from 'lucide-react';
import { Loader } from '../../components/ui/Loader';

export function SuperDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalColleges: 0,
    totalContests: 0,
    totalProblems: 0,
    totalSubmissions: 0,
    submissionsToday: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        // Use the correct /super/analytics and /super/metrics routes
        const [analyticsRes, metricsRes] = await Promise.allSettled([
          api.get('/super/analytics'),
          api.get('/super/metrics')
        ]);

        const analytics = analyticsRes.status === 'fulfilled' ? analyticsRes.value.data : {};
        const metrics = metricsRes.status === 'fulfilled' ? metricsRes.value.data : {};

        setStats({
          totalUsers: metrics.users || analytics.totalUsers || 0,
          totalColleges: metrics.colleges || analytics.totalColleges || 0,
          totalContests: metrics.contests || analytics.totalContests || 0,
          totalProblems: analytics.totalProblems || 0,
          totalSubmissions: metrics.submissions || 0,
          submissionsToday: metrics.submissionsToday || 0
        });
      } catch (err) {
        console.error('Failed to load super stats', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-surface border border-outline-variant rounded-2xl p-6 flex justify-between h-32 shadow-sm">
                <div className="flex flex-col justify-between">
                  <div className="h-3 w-24 bg-surface-container-highest rounded"></div>
                  <div className="h-10 w-20 bg-surface-container-highest rounded mt-2"></div>
                </div>
                <div className="h-12 w-12 bg-surface-container-highest rounded-xl"></div>
              </div>
            ))}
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
              Platform Overview <Globe className="text-tertiary" size={28} />
            </h1>
            <p className="text-on-surface-variant mt-2 font-body-md">Global metrics and system status — live from the database.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold bg-tertiary-container/20 text-tertiary border border-tertiary/20 px-4 py-2 rounded-full uppercase tracking-wider shadow-sm">
              Super Admin Access
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {[
            { label: 'Total Institutions', value: stats.totalColleges, icon: Building2, color: 'text-tertiary' },
            { label: 'Global Users', value: stats.totalUsers.toLocaleString(), icon: Users, color: 'text-primary' },
            { label: 'Total Contests', value: stats.totalContests, icon: Trophy, color: 'text-yellow-500' },
            { label: 'Total Problems', value: stats.totalProblems, icon: Code2, color: 'text-primary' },
            { label: 'Total Submissions', value: stats.totalSubmissions.toLocaleString(), icon: Globe, color: 'text-tertiary' },
            { label: 'Submissions Today', value: stats.submissionsToday.toLocaleString(), icon: Activity, color: 'text-green-500' },
          ].map((stat, i) => (
            <div key={i} className="bg-surface border border-outline-variant rounded-2xl p-6 flex flex-col justify-between shadow-sm hover:border-primary transition-colors">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs text-on-surface-variant font-bold uppercase tracking-wider">{stat.label}</span>
                  <h3 className="text-4xl font-extrabold mt-1 text-primary">{loading ? '...' : stat.value}</h3>
                </div>
                <div className="bg-surface-container-highest border border-outline-variant p-3 rounded-xl shadow-sm">
                  <stat.icon size={24} className={stat.color} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

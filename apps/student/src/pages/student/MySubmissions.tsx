import { api } from '../../api/axios';
import { useQuery } from '@tanstack/react-query';
import { History, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Skeleton } from '../../components/ui/Skeleton';

export function MySubmissions() {
  const { data, isLoading } = useQuery({
    queryKey: ['mySubmissions'],
    queryFn: async () => {
      const res = await api.get('/submissions?limit=30');
      return res.data;
    }
  });

  const submissions = data?.data || [];

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background text-on-background w-full grid-bg">
      <div className="p-8 max-w-7xl mx-auto w-full flex flex-col gap-8">
        <header className="flex justify-between items-end shrink-0">
          <div>
            <h1 className="text-3xl font-extrabold mb-2 flex items-center gap-2">
              <History className="text-primary" /> My Submissions
            </h1>
            <p className="text-on-surface-variant font-medium">Review your past solutions and their execution results.</p>
          </div>
        </header>

        <div className="card-modern flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-auto scrollbar-thin">
            <table className="w-full text-left whitespace-nowrap">
              <thead className="bg-surface-container-low sticky top-0 z-10 border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Time Submitted</th>
                  <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Problem</th>
                  <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Runtime / Memory</th>
                  <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider">Language</th>
                  <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-wider text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/50">
                {isLoading ? (
                  Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-6 py-4"><Skeleton className="h-6 w-32" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-6 w-48" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-6 w-16" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-6 w-24" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-6 w-12" /></td>
                      <td className="px-6 py-4 text-right"><Skeleton className="h-6 w-12 ml-auto" /></td>
                    </tr>
                  ))
                ) : submissions.map((sub: any) => (
                  <tr key={sub.id} className="hover:bg-surface-container transition-colors group">
                    <td className="px-6 py-4 font-mono text-sm text-on-surface-variant">
                      {new Date(sub.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 font-semibold text-on-surface">
                      {sub.problem?.title || 'Unknown Problem'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                        sub.verdict === 'AC' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}>
                        {sub.verdict === 'AC' ? 'ACCEPTED' : sub.verdict}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-sm text-on-surface-variant">
                      {sub.runtimeMs ? `${sub.runtimeMs}ms` : '-'} / {sub.memoryKb ? `${Math.round(sub.memoryKb/1024)}MB` : '-'}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-on-surface-variant uppercase tracking-wider">
                      {sub.language}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link 
                        to={`/app/submissions/${sub.id}`}
                        className="inline-flex items-center gap-1 text-primary hover:underline transition-colors font-bold text-sm opacity-0 group-hover:opacity-100"
                      >
                        <Eye size={16} /> View
                      </Link>
                    </td>
                  </tr>
                ))}
                {submissions.length === 0 && !isLoading && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-on-surface-variant font-semibold">
                      No submissions found.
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

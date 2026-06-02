import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../../api/axios';
import { getVerdictLabel } from '../../hooks/useSubmission';
import { Loader } from '../../components/ui/Loader';

export function SubmissionDetail() {
  const { id } = useParams();
  const [submission, setSubmission] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    setLoading(true);
    api.get(`/submissions/${id}`)
      .then(({ data }) => {
        setSubmission(data);
        setError(null);
      })
      .catch((err) => {
        setError(err.response?.data?.error?.message || 'Failed to load submission');
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full text-on-background">
        <div className="p-8 max-w-5xl mx-auto w-full flex flex-col gap-6">
          <header className="flex flex-col gap-4 shrink-0 animate-pulse">
            <div className="h-4 w-32 bg-surface-container-highest rounded"></div>
            <div className="flex justify-between items-start gap-4">
              <div>
                <div className="h-8 w-64 bg-surface-container-highest rounded mb-2"></div>
                <div className="h-4 w-48 bg-surface-container-highest rounded mt-1"></div>
                <div className="h-3 w-32 bg-surface-container-highest rounded mt-2"></div>
              </div>
              <div className="h-10 w-32 bg-surface-container-highest rounded-lg"></div>
            </div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
            <div className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i}>
                  <div className="h-3 w-16 bg-surface-container-highest rounded mb-2"></div>
                  <div className="h-5 w-24 bg-surface-container-highest rounded"></div>
                </div>
              ))}
            </div>
            <div className="md:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col min-h-[320px]">
              <div className="bg-surface px-4 py-3 border-b border-outline-variant">
                <div className="h-3 w-24 bg-surface-container-highest rounded"></div>
              </div>
              <div className="flex-1 p-4 flex flex-col gap-3">
                <div className="h-4 w-3/4 bg-surface-container-highest rounded"></div>
                <div className="h-4 w-1/2 bg-surface-container-highest rounded"></div>
                <div className="h-4 w-2/3 bg-surface-container-highest rounded"></div>
                <div className="h-4 w-5/6 bg-surface-container-highest rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-background text-on-background p-8">
        <XCircle className="text-red-500 mb-4" size={40} />
        <p className="text-on-surface-variant mb-4">{error || 'Submission not found'}</p>
        <Link to="/app/submissions" className="text-primary-container hover:underline">Back to Submissions</Link>
      </div>
    );
  }

  const accepted = submission.verdict === 'AC';

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full text-on-background">
      <div className="p-8 max-w-5xl mx-auto w-full flex flex-col gap-6">
        <header className="flex flex-col gap-4 shrink-0">
          <Link to="/app/submissions" className="flex items-center gap-2 text-on-surface-variant hover:text-on-background transition-colors text-sm w-fit">
            <ArrowLeft size={16} /> Back to Submissions
          </Link>
          <div className="flex justify-between items-start gap-4">
            <div>
              <h1 className="text-2xl font-bold mb-2">
                {submission.problem?.title || 'Problem'}
              </h1>
              <p className="text-on-surface-variant text-sm">Submission ID: {submission.id}</p>
              <p className="text-outline text-xs mt-1">
                {new Date(submission.createdAt).toLocaleString()}
              </p>
            </div>
            <div className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold shrink-0 ${
              accepted ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
            }`}>
              {accepted ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
              {getVerdictLabel(submission.verdict)}
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-outline mb-1">Language</p>
              <p className="font-semibold">{submission.language}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-outline mb-1">Runtime</p>
              <p className="font-mono">{submission.runtimeMs != null ? `${submission.runtimeMs} ms` : '—'}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-outline mb-1">Memory</p>
              <p className="font-mono">{submission.memoryKb != null ? `${submission.memoryKb} KB` : '—'}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-outline mb-1">Testcases</p>
              <p className="font-semibold">
                {submission.passedCount != null && submission.totalCount != null
                  ? `${submission.passedCount} / ${submission.totalCount}`
                  : '—'}
              </p>
            </div>
          </div>

          <div className="md:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col min-h-[320px]">
            <div className="bg-surface px-4 py-2 text-xs uppercase tracking-wider text-on-surface-variant border-b border-outline-variant">
              Submitted Code
            </div>
            <textarea
              readOnly
              value={submission.code || '// Code unavailable'}
              className="flex-1 w-full bg-transparent text-[#d4d4d4] font-mono text-sm p-4 outline-none resize-none min-h-[280px]"
              spellCheck={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

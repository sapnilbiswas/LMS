import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { api } from '../../api/axios';
import { getVerdictLabel } from '../../hooks/useSubmission';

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
      <div className="flex-1 flex items-center justify-center bg-[#0a0f1d] text-white">
        <Loader2 className="animate-spin text-primary-container" size={32} />
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#0a0f1d] text-white p-8">
        <XCircle className="text-red-500 mb-4" size={40} />
        <p className="text-gray-400 mb-4">{error || 'Submission not found'}</p>
        <Link to="/app/submissions" className="text-primary-container hover:underline">Back to Submissions</Link>
      </div>
    );
  }

  const accepted = submission.verdict === 'AC';

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-[#0a0f1d] w-full text-white">
      <div className="p-8 max-w-5xl mx-auto w-full flex flex-col gap-6">
        <header className="flex flex-col gap-4 shrink-0">
          <Link to="/app/submissions" className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm w-fit">
            <ArrowLeft size={16} /> Back to Submissions
          </Link>
          <div className="flex justify-between items-start gap-4">
            <div>
              <h1 className="text-2xl font-bold mb-2">
                {submission.problem?.title || 'Problem'}
              </h1>
              <p className="text-gray-400 text-sm">Submission ID: {submission.id}</p>
              <p className="text-gray-500 text-xs mt-1">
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
          <div className="bg-[#111827] border border-[#2d3748] rounded-xl p-6 flex flex-col gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">Language</p>
              <p className="font-semibold">{submission.language}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">Runtime</p>
              <p className="font-mono">{submission.runtimeMs != null ? `${submission.runtimeMs} ms` : '—'}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">Memory</p>
              <p className="font-mono">{submission.memoryKb != null ? `${submission.memoryKb} KB` : '—'}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">Testcases</p>
              <p className="font-semibold">
                {submission.passedCount != null && submission.totalCount != null
                  ? `${submission.passedCount} / ${submission.totalCount}`
                  : '—'}
              </p>
            </div>
          </div>

          <div className="md:col-span-2 bg-[#1e1e1e] border border-[#2d3748] rounded-xl overflow-hidden flex flex-col min-h-[320px]">
            <div className="bg-[#111827] px-4 py-2 text-xs uppercase tracking-wider text-gray-400 border-b border-[#2d3748]">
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

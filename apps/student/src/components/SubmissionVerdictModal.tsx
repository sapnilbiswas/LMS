import { CheckCircle2, XCircle, Cpu, Terminal, Sparkles } from 'lucide-react';
import { getVerdictLabel } from '../../hooks/useSubmission';

interface SubmissionVerdictModalProps {
  verdict: any;
  onClose: () => void;
  closeLabel?: string;
}

export function SubmissionVerdictModal({ verdict, onClose, closeLabel = 'Close & Edit Code' }: SubmissionVerdictModalProps) {
  const accepted = verdict.verdict === 'AC';

  return (
    <div className="absolute inset-0 bg-[#070b16]/95 z-30 flex flex-col items-center justify-center p-8 transition-all animate-in fade-in zoom-in duration-200">
      <div className="max-w-md w-full bg-[#111827] border border-[#2d3748] rounded-2xl p-6 shadow-2xl flex flex-col items-center text-center">
        {accepted ? (
          <>
            <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mb-4">
              <CheckCircle2 size={36} className="text-green-400" />
            </div>
            <h3 className="text-2xl font-extrabold text-green-400 mb-1 flex items-center gap-1.5 justify-center">
              Accepted <Sparkles className="text-yellow-500" size={18} />
            </h3>
            <p className="text-sm text-gray-400 mb-6">
              Passed all {verdict.totalCount ?? ''} testcases.
            </p>
          </>
        ) : (
          <>
            <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mb-4">
              <XCircle size={36} className="text-red-400" />
            </div>
            <h3 className="text-2xl font-extrabold text-red-400 mb-1">
              {getVerdictLabel(verdict.verdict)}
            </h3>
            <p className="text-sm text-gray-400 mb-6">
              {verdict.passedCount != null && verdict.totalCount != null
                ? `Passed ${verdict.passedCount} of ${verdict.totalCount} testcases.`
                : 'Your solution did not pass all testcases.'}
            </p>
          </>
        )}

        <div className="grid grid-cols-2 gap-4 w-full p-4 bg-[#1f2937]/50 rounded-xl border border-[#2d3748] mb-6 text-sm font-mono">
          <div className="text-left">
            <span className="text-gray-400 text-xs block mb-0.5">RUNTIME</span>
            <span className="font-bold flex items-center gap-1 text-white">
              <Cpu size={14} className="text-primary-container" /> {verdict.runtimeMs ?? '—'} ms
            </span>
          </div>
          <div className="text-left">
            <span className="text-gray-400 text-xs block mb-0.5">MEMORY</span>
            <span className="font-bold flex items-center gap-1 text-white">
              <Terminal size={14} className="text-tertiary" /> {verdict.memoryKb ?? '—'} KB
            </span>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full bg-[#1e293b] hover:bg-[#2d3748] text-white py-3 rounded-xl font-bold transition-all border border-[#334155]"
        >
          {closeLabel}
        </button>
      </div>
    </div>
  );
}

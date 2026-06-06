import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { useAuth } from '../../contexts/AuthContext';
import { Loader2 } from 'lucide-react';

export function CollegeOnboardingModal({ onClose, onSuccess }: { onClose: () => void, onSuccess: () => void }) {
  const { setUser } = useAuth();
  const [colleges, setColleges] = useState<any[]>([]);
  const [collegeCode, setCollegeCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [pendingApproval, setPendingApproval] = useState(false);

  useEffect(() => {
    api.get('/auth/colleges').then(({ data }) => {
      setColleges(data);
      setFetching(false);
    }).catch(() => {
      setFetching(false);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payloadCode = collegeCode === 'OTHER' ? '' : collegeCode;
      const { data } = await api.put('/auth/me', { collegeCode: payloadCode });
      
      if (data.user.approvalStatus === 'PENDING') {
        setPendingApproval(true);
        await api.post('/auth/logout');
        setUser(null);
      } else {
        localStorage.setItem('has_completed_onboarding', 'true');
        setUser(data.user);
        onSuccess();
      }
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to set college');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050814]/80 backdrop-blur-sm p-4">
      <div className="bg-[#0b1329] border border-indigo-500/20 rounded-3xl w-full max-w-md p-8 shadow-[0_8px_32px_0_rgba(79,70,229,0.25)] relative overflow-hidden">
        <h2 className="text-2xl font-extrabold text-white mb-2 tracking-tight">Welcome to AlgoNexus!</h2>
        <p className="text-indigo-200/80 text-sm mb-6 leading-relaxed">Please select your college to complete your profile. If your college is not listed, then select "Other".</p>
        
        {pendingApproval ? (
          <div className="text-center py-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-yellow-500/20 text-yellow-400 mb-4 shadow-lg shadow-yellow-500/10">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Pending Approval</h3>
            <p className="text-indigo-200/80 text-sm mb-6 leading-relaxed">Your registration request has been sent to your college admin. You will be able to access the platform once they approve your account.</p>
            <button
              onClick={() => window.location.href = '/auth/student-login'}
              className="w-full py-3 bg-[#111827] text-indigo-200 rounded-xl font-bold hover:bg-[#1f2937] transition-all text-sm border border-indigo-500/20 hover:text-white"
            >
              Return to Login
            </button>
          </div>
        ) : fetching ? (
          <div className="flex justify-center p-8"><Loader2 className="animate-spin text-indigo-400" size={32} /></div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-1.5">
              <label className="block text-indigo-100/90 text-sm font-bold tracking-wide">Select College</label>
              <div className="relative">
                <select
                  value={collegeCode}
                  onChange={e => setCollegeCode(e.target.value)}
                  className="w-full px-4 py-3 bg-[#050814]/50 border border-indigo-500/20 rounded-xl focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 outline-none text-white transition-all text-sm shadow-inner appearance-none cursor-pointer"
                  required
                >
                  <option value="" disabled>-- Choose an option --</option>
                  {colleges.map(c => (
                    <option key={c.id} value={c.slug} className="bg-[#050814]">{c.name}</option>
                  ))}
                  <option value="OTHER" className="bg-[#050814]">Other (Global Student)</option>
                </select>
                <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-indigo-300">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>
            </div>
            
            <div className="pt-2 flex gap-3">
              <button
                type="submit"
                disabled={loading || !collegeCode}
                className="w-full py-3 bg-gradient-to-r from-indigo-600 to-blue-500 text-white rounded-xl font-extrabold hover:from-indigo-500 hover:to-blue-400 transition-all shadow-[0_4px_15px_rgba(79,70,229,0.4)] disabled:opacity-50 disabled:cursor-not-allowed text-sm uppercase tracking-wider"
              >
                {loading ? 'Saving...' : 'Continue'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../../api/axios';
import { useAuth } from '../../contexts/AuthContext';
import { BookOpen } from 'lucide-react';

export function Signup() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    collegeCode: ''
  });
  const [colleges, setColleges] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  useEffect(() => {
    api.get('/auth/colleges').then(({ data }) => setColleges(data)).catch(() => {});
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payloadCode = formData.collegeCode === 'OTHER' ? '' : formData.collegeCode;
      const { data } = await api.post('/auth/signup', { ...formData, collegeCode: payloadCode });
      
      if (data.pending) {
        setPendingApproval(true);
      } else {
        localStorage.setItem('has_completed_onboarding', 'true');
        login(data.accessToken, { ...data.user, collegeName: data.college?.name });
        navigate('/app', { replace: true });
      }
    } catch (err: any) {
      const errMsg = err.response?.data?.error?.message;
      if (Array.isArray(errMsg)) {
        setError(errMsg.map((issue: any) => `${issue.path.join('.')}: ${issue.message}`).join(', '));
      } else if (typeof errMsg === 'string') {
        setError(errMsg);
      } else if (err.response?.data?.error && typeof err.response.data.error === 'string') {
        setError(err.response.data.error);
      } else if (!err.response) {
        setError('Network error: Could not reach the server.');
      } else {
        setError('Failed to register. Please ensure your college code is correct.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center bg-[#111827]/80 backdrop-blur-md p-4 rounded-2xl mb-4 border border-[#1f2937] shadow-xl">
          <BookOpen size={32} className="text-indigo-400 drop-shadow-md" />
        </div>
        <h1 className="text-3xl font-extrabold text-white mb-2 drop-shadow-md tracking-tight">
          Create Account
        </h1>
        <p className="text-indigo-200/80 text-sm font-medium">Join your institution on AlgoNexus</p>
      </div>
      
      <div className="bg-[#0b1329]/60 backdrop-blur-xl border border-indigo-500/20 rounded-3xl p-8 shadow-[0_8px_32px_0_rgba(79,70,229,0.15)]">
        {pendingApproval ? (
          <div className="text-center py-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-yellow-500/20 text-yellow-400 mb-4 shadow-lg shadow-yellow-500/10">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Pending Approval</h3>
            <p className="text-indigo-200/80 text-sm mb-6 leading-relaxed">Your registration request has been sent to your college admin. You will be able to access the platform once they approve your account.</p>
            <Link
              to="/auth/student-login"
              className="block w-full py-3 bg-[#111827] text-indigo-200 rounded-xl font-bold hover:bg-[#1f2937] transition-all text-sm border border-indigo-500/20 hover:text-white"
            >
              Return to Login
            </Link>
          </div>
        ) : (
          <>
            {error && (
          <div className="mb-6 p-3 bg-red-500/20 backdrop-blur-md border border-red-500/50 text-white rounded-xl text-sm flex items-center justify-center shadow-lg font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-indigo-100/90 text-sm font-bold tracking-wide">Full Name</label>
            <input
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-[#050814]/50 border border-indigo-500/20 rounded-xl focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 outline-none text-white transition-all placeholder:text-indigo-200/40 text-sm shadow-inner"
              placeholder="e.g. John Doe"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-indigo-100/90 text-sm font-bold tracking-wide">Email Address</label>
            <input
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-[#050814]/50 border border-indigo-500/20 rounded-xl focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 outline-none text-white transition-all placeholder:text-indigo-200/40 text-sm shadow-inner"
              placeholder="student@example.com"
              required
              disabled={loading}
            />
          </div>
          
          <div className="space-y-1.5">
            <label className="block text-indigo-100/90 text-sm font-bold tracking-wide">Password</label>
            <input
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-[#050814]/50 border border-indigo-500/20 rounded-xl focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 outline-none text-white transition-all placeholder:text-indigo-200/40 text-sm shadow-inner"
              placeholder="••••••••"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-indigo-100/90 text-sm font-bold tracking-wide">Select College</label>
            <div className="relative">
              <select
                name="collegeCode"
                value={formData.collegeCode}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-[#050814]/50 border border-indigo-500/20 rounded-xl focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 outline-none text-white transition-all text-sm shadow-inner appearance-none cursor-pointer"
                disabled={loading}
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

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 mt-6 bg-gradient-to-r from-indigo-600 to-blue-500 text-white rounded-xl font-extrabold hover:from-indigo-500 hover:to-blue-400 transition-all shadow-[0_4px_15px_rgba(79,70,229,0.4)] hover:shadow-[0_6px_20px_rgba(79,70,229,0.6)] disabled:opacity-70 disabled:cursor-not-allowed text-sm uppercase tracking-wider transform hover:-translate-y-0.5 border border-indigo-400/20"
          >
            {loading ? 'Creating Account...' : 'SIGN UP'}
          </button>
        </form>
          </>
        )}
      </div>

      <div className="mt-8 text-center bg-[#0b1329]/40 backdrop-blur-md rounded-full py-3 px-6 border border-indigo-500/10 shadow-lg inline-block w-full">
        <p className="text-indigo-100/80 text-sm font-medium">
          Already have an account?{' '}
          <Link to="/auth/login" className="text-indigo-400 font-extrabold hover:text-indigo-300 hover:underline transition-colors drop-shadow-md">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

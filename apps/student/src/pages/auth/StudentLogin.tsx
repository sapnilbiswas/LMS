import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../api/axios';
import { GoogleLogin } from '@react-oauth/google';
import { BookOpen } from 'lucide-react';
import { CollegeOnboardingModal } from './CollegeOnboardingModal';

export function StudentLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      login(data.accessToken, { ...data.user, collegeName: data.college?.name });
      navigate('/app', { replace: true });
    } catch (err: any) {
      const errMsg = err.response?.data?.error?.message;
      if (Array.isArray(errMsg)) {
        setError(errMsg.map((issue: any) => `${issue.path.join('.')}: ${issue.message}`).join(', '));
      } else if (typeof errMsg === 'string') {
        setError(errMsg);
      } else {
        setError(err.response?.data?.error || 'Failed to login. Please verify your credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      if (credentialResponse.credential) {
        setIsLoading(true);
        const { isNewUser, user } = await loginWithGoogle(credentialResponse.credential) as any;
        const hasOnboarded = localStorage.getItem('has_completed_onboarding');
        
        if (isNewUser || (!user.collegeId && !hasOnboarded)) {
          setShowModal(true);
        } else {
          localStorage.setItem('has_completed_onboarding', 'true');
          navigate('/app', { replace: true });
        }
      }
    } catch (err: any) {
      console.error("Google Login Backend Error:", err);
      const errorMsg = err.response?.data?.error?.message || err.response?.data?.error || err.message || 'Google Login Failed';
      setError(`Google Sign-In Error: ${errorMsg}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center bg-[#111827]/80 backdrop-blur-md p-4 rounded-2xl mb-4 border border-[#1f2937] shadow-xl">
          <BookOpen size={32} className="text-indigo-400 drop-shadow-md" />
        </div>
        <h1 className="text-3xl font-extrabold text-white mb-2 drop-shadow-md tracking-tight">
          Student Portal
        </h1>
        <p className="text-indigo-200/80 text-sm font-medium">Your learning journey starts here</p>
      </div>
      
      <div className="bg-[#0b1329]/60 backdrop-blur-xl border border-indigo-500/20 rounded-3xl p-8 shadow-[0_8px_32px_0_rgba(79,70,229,0.15)]">
        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-3 bg-red-500/20 backdrop-blur-md border border-red-500/50 text-white rounded-xl text-sm flex items-center justify-center shadow-lg font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="block text-indigo-100/90 text-sm font-bold tracking-wide">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-[#050814]/50 border border-indigo-500/20 rounded-xl focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 outline-none text-white transition-all placeholder:text-indigo-200/40 text-sm shadow-inner"
              placeholder="name@example.com"
              required
              disabled={isLoading}
            />
          </div>
          
          <div className="space-y-1.5">
            <label className="block text-indigo-100/90 text-sm font-bold tracking-wide">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-[#050814]/50 border border-indigo-500/20 rounded-xl focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 outline-none text-white transition-all placeholder:text-indigo-200/40 text-sm shadow-inner"
              placeholder="••••••••"
              required
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 mt-4 bg-gradient-to-r from-indigo-600 to-blue-500 text-white rounded-xl font-extrabold hover:from-indigo-500 hover:to-blue-400 transition-all shadow-[0_4px_15px_rgba(79,70,229,0.4)] hover:shadow-[0_6px_20px_rgba(79,70,229,0.6)] disabled:opacity-70 disabled:cursor-not-allowed text-sm uppercase tracking-wider transform hover:-translate-y-0.5 border border-indigo-400/20"
          >
            {isLoading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="flex items-center gap-3 my-7">
          <div className="h-px bg-indigo-500/20 flex-1"></div>
          <span className="text-indigo-200/50 text-xs font-bold uppercase tracking-widest">or</span>
          <div className="h-px bg-indigo-500/20 flex-1"></div>
        </div>

        <div className="w-full flex justify-center hover:scale-[1.02] transition-transform duration-200 shadow-lg rounded-full">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setError('Google Sign-In was cancelled or failed to initialize.')}
            useOneTap
            shape="pill"
            theme="filled_black"
            size="large"
            text="signin_with"
            width="320"
          />
        </div>
      </div>

      <div className="mt-8 text-center bg-[#0b1329]/40 backdrop-blur-md rounded-full py-3 px-6 border border-indigo-500/10 shadow-lg inline-block w-full">
        <p className="text-indigo-100/80 text-sm font-medium">
          Don't have an account?{' '}
          <Link to="/auth/signup" className="text-indigo-400 font-extrabold hover:text-indigo-300 hover:underline transition-colors drop-shadow-md">
            Sign up today
          </Link>
        </p>
      </div>

      {showModal && (
        <CollegeOnboardingModal 
          onClose={() => navigate('/app', { replace: true })}
          onSuccess={() => navigate('/app', { replace: true })}
        />
      )}
    </div>
  );
}

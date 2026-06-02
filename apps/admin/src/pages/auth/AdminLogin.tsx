import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../api/axios';
import { Shield } from 'lucide-react';

export function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      login(data.accessToken, data.user);
      navigate('/admin', { replace: true });
    } catch (err: any) {
      const errMsg = err.response?.data?.error?.message;
      if (Array.isArray(errMsg)) {
        setError(errMsg.map((issue: any) => `${issue.path.join('.')}: ${issue.message}`).join(', '));
      } else if (typeof errMsg === 'string') {
        setError(errMsg);
      } else {
        setError(err.response?.data?.error || 'Failed to login. Please check your credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative w-full max-w-md mx-auto">
      {/* Decorative background glow */}
      
      
      <div className="relative bg-surface-container-low  border border-outline-variant rounded-2xl p-8 sm:p-10 shadow-2xl flex flex-col items-center">
        
        {/* Header Section */}
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="bg-primary-container p-4 rounded-2xl mb-4 ring-1 ring-primary/20 shadow-sm transform -rotate-3 transition-transform hover:rotate-0">
            <Shield size={40} className="text-primary" />
          </div>
          <h1 className="font-headline-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary mb-2">
            College Admin
          </h1>
          <p className="text-on-surface-variant font-body-md">Institution Management Portal</p>
        </div>
        
        {/* Error Alert */}
        {error && (
          <div className="w-full mb-6 p-4 bg-error-container/50 border border-error-container text-on-error-container rounded-lg font-body-sm text-center shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
            {error}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5 w-full">
          <div className="space-y-1.5 group">
            <label className="block text-on-surface-variant font-label-caps tracking-wide group-focus-within:text-primary transition-colors">
              Admin Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-surface-container-lowest border border-outline-variant rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none text-on-surface transition-all placeholder:text-outline/50 shadow-inner"
              placeholder="admin@college.edu"
              required
              disabled={isLoading}
            />
          </div>
          
          <div className="space-y-1.5 group">
            <label className="block text-on-surface-variant font-label-caps tracking-wide group-focus-within:text-primary transition-colors">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-surface-container-lowest border border-outline-variant rounded-xl focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none text-on-surface transition-all placeholder:text-outline/50 shadow-inner"
              placeholder="••••••••"
              required
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 mt-2 bg-gradient-to-r from-primary to-primary-container text-on-primary rounded-xl font-bold hover:shadow-lg hover:shadow-primary/30 transform hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none flex justify-center items-center gap-2"
          >
            {isLoading ? 'Authenticating...' : 'Sign In as Admin'}
          </button>
        </form>

        {/* Footer */}
        <div className="w-full mt-8 pt-6 border-t border-outline-variant text-center">
          <a href="http://localhost:3000/auth/login" className="inline-flex items-center text-secondary hover:text-primary font-medium text-sm transition-colors hover:underline decoration-primary/50 underline-offset-4 gap-1">
            <span className="text-lg">←</span> Return to Student Login
          </a>
        </div>
      </div>
    </div>
  );
}

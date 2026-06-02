import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../api/axios';
import { ShieldAlert } from 'lucide-react';

export function SuperLogin() {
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
      navigate('/super', { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to authenticate super admin.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative w-full max-w-md mx-auto">
      {/* Decorative background glow specific to super admin */}
      <div className="absolute -inset-0.5 bg-gradient-to-r from-tertiary to-error rounded-2xl blur opacity-30 animate-pulse"></div>
      
      <div className="relative bg-surface-container-low  border border-outline-variant rounded-2xl p-8 sm:p-10 shadow-2xl flex flex-col items-center">
        
        {/* Header Section */}
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="bg-tertiary/10 p-4 rounded-2xl mb-4 ring-1 ring-tertiary/20 shadow-sm transform hover:scale-110 transition-transform">
            <ShieldAlert size={40} className="text-tertiary animate-pulse" />
          </div>
          <h1 className="font-headline-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-tertiary to-error mb-2">
            Super Admin
          </h1>
          <p className="text-on-surface-variant font-body-md uppercase tracking-widest text-xs font-bold">
            Global Platform Controller
          </p>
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
            <label className="block text-on-surface-variant font-label-caps tracking-wide group-focus-within:text-tertiary transition-colors">
              Super Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-surface-container-lowest border border-outline-variant rounded-xl focus:ring-2 focus:ring-tertiary/50 focus:border-tertiary outline-none text-on-surface transition-all placeholder:text-outline/50 shadow-inner"
              placeholder="super@platform.internal"
              required
              disabled={isLoading}
            />
          </div>
          
          <div className="space-y-1.5 group">
            <label className="block text-on-surface-variant font-label-caps tracking-wide group-focus-within:text-tertiary transition-colors">
              Master Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-surface-container-lowest border border-outline-variant rounded-xl focus:ring-2 focus:ring-tertiary/50 focus:border-tertiary outline-none text-on-surface transition-all placeholder:text-outline/50 shadow-inner"
              placeholder="••••••••"
              required
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 mt-2 bg-gradient-to-r from-tertiary to-tertiary-container text-on-tertiary rounded-xl font-bold hover:shadow-lg hover:shadow-tertiary/30 transform hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none flex justify-center items-center gap-2"
          >
            {isLoading ? 'Authenticating...' : 'Secure Login'}
          </button>
        </form>

        {/* Footer */}
        <div className="w-full mt-8 pt-6 border-t border-outline-variant text-center">
          <a href="http://localhost:3000/auth/login" className="inline-flex items-center text-secondary hover:text-tertiary font-medium text-sm transition-colors hover:underline decoration-tertiary/50 underline-offset-4 gap-1">
            <span className="text-lg">←</span> Return to Public Portal
          </a>
        </div>
      </div>
    </div>
  );
}

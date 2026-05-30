import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../api/axios';
import { ShieldAlert } from 'lucide-react';

export function SuperLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post('/auth/login', { email, password });
      login(data.accessToken, data.user);
      navigate('/super', { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to login');
    }
  };


  return (
    <div className="bg-surface border border-outline-variant rounded-xl p-8 shadow-lg">
      <div className="text-center mb-8 flex flex-col items-center">
        <ShieldAlert size={48} className="text-tertiary mb-4" />
        <h1 className="font-headline-lg font-bold text-tertiary mb-2">Super Admin</h1>
        <p className="text-on-surface-variant font-body-md">Global Platform Controller</p>
      </div>
      
      {error && (
        <div className="mb-4 p-3 bg-error-container text-on-error-container rounded-lg font-body-sm text-center">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-on-surface font-label-caps mb-1">Super Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-tertiary focus:border-tertiary outline-none text-on-surface"
            required
          />
        </div>
        
        <div>
          <label className="block text-on-surface font-label-caps mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-tertiary focus:border-tertiary outline-none text-on-surface"
            required
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 mt-6 bg-tertiary text-on-tertiary rounded-lg font-bold hover:bg-tertiary/90 transition-colors shadow-sm"
        >
          Authenticate
        </button>
      </form>

      <div className="mt-6 text-center pt-4 border-t border-outline-variant/50">
        <a href="http://localhost:3000/auth/login" className="text-secondary hover:text-primary transition-colors font-body-sm">
          Return to Student Login
        </a>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../api/axios';
import { GoogleLogin } from '@react-oauth/google';

export function StudentLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post('/auth/login', { email, password });
      login(data.accessToken, data.user);
      navigate('/app', { replace: true });
    } catch (err: any) {
      const errMsg = err.response?.data?.error?.message;
      if (Array.isArray(errMsg)) {
        setError(errMsg.map((issue: any) => `${issue.path.join('.')}: ${issue.message}`).join(', '));
      } else if (typeof errMsg === 'string') {
        setError(errMsg);
      } else {
        setError(err.response?.data?.error || 'Failed to login');
      }
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      if (credentialResponse.credential) {
        await loginWithGoogle(credentialResponse.credential);
        navigate('/app', { replace: true });
      }
    } catch (err: any) {
      console.error("Google Login Backend Error:", err);
      if (err.response?.data?.error?.message) {
        setError(err.response.data.error.message);
      } else if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else if (err.message) {
        setError(`Error: ${err.message}`);
      } else {
        setError('Google Login Failed');
      }
    }
  };

  return (
    <div className="bg-surface border border-outline-variant rounded-xl p-8 shadow-lg">
      <div className="text-center mb-8">
        <h1 className="font-headline-lg font-bold text-primary mb-2">Student Portal</h1>
        <p className="text-on-surface-variant font-body-md">Sign in to AlgoNexus</p>
      </div>
      
      {error && (
        <div className="mb-4 p-3 bg-error-container text-on-error-container rounded-lg font-body-sm text-center">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-on-surface font-label-caps mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none text-on-surface"
            required
          />
        </div>
        
        <div>
          <label className="block text-on-surface font-label-caps mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none text-on-surface"
            required
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 mt-6 bg-primary text-on-primary rounded-lg font-bold hover:bg-primary/90 transition-colors shadow-sm"
        >
          Sign In
        </button>
      </form>

      <div className="mt-4 flex items-center justify-center">
        <GoogleLogin
          onSuccess={handleGoogleSuccess}
          onError={() => setError('Google Login Failed')}
        />
      </div>

      <div className="mt-6 text-center space-y-2">
        <p className="text-on-surface-variant font-body-sm">
          Don't have an account? <Link to="/auth/signup" className="text-primary hover:underline">Sign up</Link>
        </p>
        <div className="pt-4 border-t border-outline-variant/50 flex flex-col gap-1 font-body-sm">
          <a href="http://localhost:3001/auth/admin-login" className="text-secondary hover:text-primary transition-colors">College Admin Login</a>
        </div>
      </div>
    </div>
  );
}

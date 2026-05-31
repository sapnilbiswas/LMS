import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../../api/axios';
import { useAuth } from '../../contexts/AuthContext';

export function Signup() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    collegeCode: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.name === 'collegeCode' ? e.target.value.toUpperCase() : e.target.value;
    setFormData(prev => ({ ...prev, [e.target.name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Corrected from /auth/register to /auth/signup
      const { data } = await api.post('/auth/signup', formData);
      // Log the user in immediately
      login(data.accessToken, data.user);
      navigate('/app', { replace: true });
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
    <div className="bg-surface border border-outline-variant rounded-xl p-8 shadow-lg">
      <div className="text-center mb-8">
        <h1 className="font-headline-lg font-bold text-primary mb-2">Create Account</h1>
        <p className="text-on-surface-variant font-body-md">Join your institution on AlgoNexus</p>
      </div>
      
      {error && (
        <div className="mb-4 p-3 bg-error-container text-on-error-container rounded-lg font-body-sm text-center">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-on-surface font-label-caps mb-1">Full Name</label>
          <input
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none text-on-surface"
            required
          />
        </div>

        <div>
          <label className="block text-on-surface font-label-caps mb-1">Email</label>
          <input
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none text-on-surface"
            required
          />
        </div>
        
        <div>
          <label className="block text-on-surface font-label-caps mb-1">Password</label>
          <input
            name="password"
            type="password"
            value={formData.password}
            onChange={handleChange}
            className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none text-on-surface"
            required
          />
        </div>

        <div>
          <label className="block text-on-surface font-label-caps mb-1">College Code (Optional)</label>
          <input
            name="collegeCode"
            type="text"
            value={formData.collegeCode}
            onChange={handleChange}
            placeholder="e.g. STANFORD"
            className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none text-on-surface uppercase"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 mt-6 bg-primary text-on-primary rounded-lg font-bold hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
        >
          {loading ? 'Creating Account...' : 'Sign Up'}
        </button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-on-surface-variant font-body-sm">
          Already have an account? <Link to="/auth/login" className="text-primary hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AuthLayout } from './components/layout/AuthLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { AdminLogin } from './pages/auth/AdminLogin';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminProblemBank } from './pages/admin/AdminProblemBank';
import { ProblemEditor } from './pages/admin/ProblemEditor';
import { ContestManager } from './pages/admin/ContestManager';
import { LiveMonitor } from './pages/admin/LiveMonitor';
import { Classrooms } from './pages/admin/Classrooms';
import { GlobalLeaderboard } from './pages/admin/GlobalLeaderboard';

const NotFound = () => <div className="p-8 text-center"><h1 className="text-4xl font-bold">404</h1><p>Not Found</p></div>;

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="h-screen w-screen flex items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/auth/admin-login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/admin" replace />;
  return <>{children}</>;
}

import { Toaster } from 'react-hot-toast';

function App() {
  return (
    <AuthProvider>
      <Toaster position="bottom-right" />
      <Router>
        <Routes>
          <Route path="/" element={<Navigate to="/admin" replace />} />
          <Route path="/auth" element={<AuthLayout />}>
            <Route path="admin-login" element={<AdminLogin />} />
          </Route>
          <Route path="/admin" element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminLayout />
            </ProtectedRoute>
          }>
            <Route index element={<AdminDashboard />} />
            <Route path="problems" element={<AdminProblemBank />} />
            <Route path="problems/:id" element={<ProblemEditor />} />
            <Route path="contests" element={<ContestManager />} />
            <Route path="contests/:id/monitor" element={<LiveMonitor />} />
            <Route path="classrooms" element={<Classrooms />} />
            <Route path="leaderboard" element={<GlobalLeaderboard />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;

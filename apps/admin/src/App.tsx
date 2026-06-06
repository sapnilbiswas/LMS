import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthLayout } from './components/layout/AuthLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { AdminLogin } from './pages/auth/AdminLogin';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminStudents } from './pages/admin/AdminStudents';
import { AdminProblemBank } from './pages/admin/AdminProblemBank';
import { ProblemEditor } from './pages/admin/ProblemEditor';
import { ContestManager } from './pages/admin/ContestManager';
import { LiveMonitor } from './pages/admin/LiveMonitor';
import { Classrooms } from './pages/admin/Classrooms';
import { GlobalLeaderboard } from './pages/admin/GlobalLeaderboard';
import { AccountApprovals } from './pages/admin/AccountApprovals';
import { Loader } from './components/ui/Loader';

const NotFound = () => <div className="p-8 text-center"><h1 className="text-4xl font-bold">404</h1><p>Not Found</p></div>;

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) {
  const { user, isLoading, logout } = useAuth();
  if (isLoading) return <Loader fullScreen message="Loading..." />;
  if (!user) return <Navigate to="/auth/admin-login" replace />;
  
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#0a0f1d] text-white gap-4">
        <h1 className="text-2xl font-bold text-red-500">Unauthorized Access</h1>
        <p>You must be an Administrator to view this portal.</p>
        <button 
          onClick={logout}
          className="bg-primary text-white px-4 py-2 rounded-lg font-bold hover:bg-primary/80 transition-colors"
        >
          Sign out and Login as Admin
        </button>
      </div>
    );
  }
  return <>{children}</>;
}

import { Toaster } from 'react-hot-toast';

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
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
            <Route path="students" element={<AdminStudents />} />
            <Route path="problems" element={<AdminProblemBank />} />
            <Route path="problems/:id" element={<ProblemEditor />} />
            <Route path="contests" element={<ContestManager />} />
            <Route path="contests/:id/monitor" element={<LiveMonitor />} />
            <Route path="classrooms" element={<Classrooms />} />
            <Route path="leaderboard" element={<GlobalLeaderboard />} />
            <Route path="approvals" element={<AccountApprovals />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;

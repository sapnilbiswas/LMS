import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthLayout } from './components/layout/AuthLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { Loader } from './components/ui/Loader';
import { Toaster } from 'react-hot-toast';

function lazyNamed<T extends Record<string, any>>(loader: () => Promise<T>, key: keyof T) {
  return lazy(() => loader().then((m) => ({ default: m[key] })));
}

const AdminLogin = lazyNamed(() => import('./pages/auth/AdminLogin'), 'AdminLogin');
const AdminDashboard = lazyNamed(() => import('./pages/admin/AdminDashboard'), 'AdminDashboard');
const AdminStudents = lazyNamed(() => import('./pages/admin/AdminStudents'), 'AdminStudents');
const AdminProblemBank = lazyNamed(() => import('./pages/admin/AdminProblemBank'), 'AdminProblemBank');
const ProblemEditor = lazyNamed(() => import('./pages/admin/ProblemEditor'), 'ProblemEditor');
const ContestManager = lazyNamed(() => import('./pages/admin/ContestManager'), 'ContestManager');
const LiveMonitor = lazyNamed(() => import('./pages/admin/LiveMonitor'), 'LiveMonitor');
const Classrooms = lazyNamed(() => import('./pages/admin/Classrooms'), 'Classrooms');
const GlobalLeaderboard = lazyNamed(() => import('./pages/admin/GlobalLeaderboard'), 'GlobalLeaderboard');
const AccountApprovals = lazyNamed(() => import('./pages/admin/AccountApprovals'), 'AccountApprovals');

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

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
      <Toaster position="bottom-right" />
      <Router>
        <Suspense fallback={<Loader fullScreen message="Loading..." />}>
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
        </Suspense>
      </Router>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;

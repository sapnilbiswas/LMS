import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthLayout } from './components/layout/AuthLayout';
import { SuperLayout } from './components/layout/SuperLayout';
import { Loader } from './components/ui/Loader';

function lazyNamed<T extends Record<string, any>>(loader: () => Promise<T>, key: keyof T) {
  return lazy(() => loader().then((m) => ({ default: m[key] })));
}

const SuperLogin = lazyNamed(() => import('./pages/auth/SuperLogin'), 'SuperLogin');
const SuperDashboard = lazyNamed(() => import('./pages/super/SuperDashboard'), 'SuperDashboard');
const CollegesList = lazyNamed(() => import('./pages/super/CollegesList'), 'CollegesList');
const CollegeDetail = lazyNamed(() => import('./pages/super/CollegeDetail'), 'CollegeDetail');
const GlobalProblemBank = lazyNamed(() => import('./pages/super/GlobalProblemBank'), 'GlobalProblemBank');
const ProblemEditor = lazyNamed(() => import('./pages/super/ProblemEditor'), 'ProblemEditor');
const StudentsList = lazyNamed(() => import('./pages/super/StudentsList'), 'StudentsList');
const StudentProfile = lazyNamed(() => import('./pages/super/StudentProfile'), 'StudentProfile');
const AdminsList = lazyNamed(() => import('./pages/super/AdminsList'), 'AdminsList');
const GlobalContests = lazyNamed(() => import('./pages/super/GlobalContests'), 'GlobalContests');

const NotFound = () => <div className="p-8 text-center"><h1 className="text-4xl font-bold">404</h1><p>Not Found</p></div>;

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <Loader fullScreen message="Loading..." />;
  if (!user) return <Navigate to="/auth/super-login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/auth/super-login" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
      <Router>
        <Suspense fallback={<Loader fullScreen message="Loading..." />}>
        <Routes>
          <Route path="/" element={<Navigate to="/super" replace />} />
          <Route path="/auth" element={<AuthLayout />}>
            <Route path="super-login" element={<SuperLogin />} />
          </Route>
          <Route path="/super" element={
            <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
              <SuperLayout />
            </ProtectedRoute>
          }>
            <Route index element={<SuperDashboard />} />
            <Route path="colleges" element={<CollegesList />} />
            <Route path="colleges/:id" element={<CollegeDetail />} />
            <Route path="admins" element={<AdminsList />} />
            <Route path="problems" element={<GlobalProblemBank />} />
            <Route path="problems/:id" element={<ProblemEditor />} />
            <Route path="contests" element={<GlobalContests />} />
            <Route path="students" element={<StudentsList />} />
            <Route path="students/:id" element={<StudentProfile />} />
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

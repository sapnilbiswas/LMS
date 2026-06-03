import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AuthLayout } from './components/layout/AuthLayout';
import { StudentLayout } from './components/layout/StudentLayout';
import { ThemeProvider } from './contexts/ThemeContext';
import { Loader } from './components/ui/Loader';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Lazy load all page components for much faster initial page loads
const StudentLogin = React.lazy(() => import('./pages/auth/StudentLogin').then(module => ({ default: module.StudentLogin })));
const Signup = React.lazy(() => import('./pages/auth/Signup').then(module => ({ default: module.Signup })));
const LandingPage = React.lazy(() => import('./pages/LandingPage').then(module => ({ default: module.LandingPage })));
const StudentDashboard = React.lazy(() => import('./pages/student/StudentDashboard').then(module => ({ default: module.StudentDashboard })));
const StudentContests = React.lazy(() => import('./pages/student/StudentContests').then(module => ({ default: module.StudentContests })));
const ContestOverview = React.lazy(() => import('./pages/student/ContestOverview').then(module => ({ default: module.ContestOverview })));
const ContestArena = React.lazy(() => import('./pages/student/ContestArena').then(module => ({ default: module.ContestArena })));
const LiveLeaderboard = React.lazy(() => import('./pages/student/LiveLeaderboard').then(module => ({ default: module.LiveLeaderboard })));
const PracticeArchive = React.lazy(() => import('./pages/student/PracticeArchive').then(module => ({ default: module.PracticeArchive })));
const PracticeSolve = React.lazy(() => import('./pages/student/PracticeSolve').then(module => ({ default: module.PracticeSolve })));
const MySubmissions = React.lazy(() => import('./pages/student/MySubmissions').then(module => ({ default: module.MySubmissions })));
const SubmissionDetail = React.lazy(() => import('./pages/student/SubmissionDetail').then(module => ({ default: module.SubmissionDetail })));
const GlobalLeaderboard = React.lazy(() => import('./pages/student/GlobalLeaderboard').then(module => ({ default: module.GlobalLeaderboard })));
const StudentProfile = React.lazy(() => import('./pages/student/StudentProfile').then(module => ({ default: module.StudentProfile })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

const NotFound = () => <div className="p-8 text-center"><h1 className="text-4xl font-bold">404</h1><p>Not Found</p></div>;

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <Loader fullScreen message="Loading Platform..." />;
  if (!user) return <Navigate to="/auth/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/app" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <Router>
            <Suspense fallback={<Loader fullScreen message="Loading..." />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/auth" element={<AuthLayout />}>
                  <Route path="login" element={<StudentLogin />} />
                  <Route path="signup" element={<Signup />} />
                </Route>
                <Route path="/app" element={
                  <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN', 'SUPER_ADMIN']}>
                    <StudentLayout />
                  </ProtectedRoute>
                }>
                  <Route index element={<StudentDashboard />} />
                  <Route path="contests" element={<StudentContests />} />
                  <Route path="contests/:id/overview" element={<ContestOverview />} />
                  <Route path="contests/:id/arena" element={<ContestArena />} />
                  <Route path="contests/:id/leaderboard" element={<LiveLeaderboard />} />
                  <Route path="practice" element={<PracticeArchive />} />
                  <Route path="practice/:id" element={<PracticeSolve />} />
                  <Route path="submissions" element={<MySubmissions />} />
                  <Route path="submissions/:id" element={<SubmissionDetail />} />
                  <Route path="leaderboard" element={<GlobalLeaderboard />} />
                  <Route path="profile" element={<StudentProfile />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </Router>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;

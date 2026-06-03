import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AuthLayout } from './components/layout/AuthLayout';
import { StudentLayout } from './components/layout/StudentLayout';
import { StudentLogin } from './pages/auth/StudentLogin';
import { Signup } from './pages/auth/Signup';
import { LandingPage } from './pages/LandingPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentContests } from './pages/student/StudentContests';
import { ContestOverview } from './pages/student/ContestOverview';
import { ContestArena } from './pages/student/ContestArena';
import { LiveLeaderboard } from './pages/student/LiveLeaderboard';
import { PracticeArchive } from './pages/student/PracticeArchive';
import { PracticeSolve } from './pages/student/PracticeSolve';
import { MySubmissions } from './pages/student/MySubmissions';
import { SubmissionDetail } from './pages/student/SubmissionDetail';
import { GlobalLeaderboard } from './pages/student/GlobalLeaderboard';
import { StudentProfile } from './pages/student/StudentProfile';

const NotFound = () => <div className="p-8 text-center"><h1 className="text-4xl font-bold">404</h1><p>Not Found</p></div>;

import { Loader } from './components/ui/Loader';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <Loader fullScreen message="Loading Platform..." />;
  if (!user) return <Navigate to="/auth/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/app" replace />;
  return <>{children}</>;
}

import { ThemeProvider } from './contexts/ThemeContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <Router>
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
          </Router>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;

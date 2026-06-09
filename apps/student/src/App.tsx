import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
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
import { LeetCodeProfile } from './pages/student/LeetCodeProfile';
import { CodeforcesProfile } from './pages/student/CodeforcesProfile';
import { CodeChefProfile } from './pages/student/CodeChefProfile';
import { SheetDetail } from './pages/student/SheetDetail';


const NotFound = () => (
  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center h-full min-h-[60vh]">
    <AlertCircle className="text-error mb-4 opacity-80" size={64} />
    <h1 className="text-6xl font-black text-on-surface mb-2">404</h1>
    <h2 className="text-2xl font-bold text-on-surface-variant mb-4">Page Not Found</h2>
    <p className="text-on-surface-variant max-w-md mb-8 leading-relaxed">
      The page you're looking for doesn't exist, has been removed, or you don't have access to it.
    </p>
    <Link to="/app" className="px-6 py-3 bg-primary text-on-primary font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20">
      Back to Dashboard
    </Link>
  </div>
);

import { Loader } from './components/ui/Loader';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) {
  const { user, isLoading, logout } = useAuth();
  if (isLoading) return <Loader fullScreen message="Loading Platform..." />;
  if (!user) return <Navigate to="/auth/login" replace />;
  
  if (user.role === 'STUDENT') {
    if (user.approvalStatus === 'PENDING' || user.approvalStatus === 'REJECTED') {
      logout();
      return <Navigate to="/auth/login" replace />;
    }
    if (!user.collegeId && !localStorage.getItem('has_completed_onboarding')) {
      logout();
      return <Navigate to="/auth/login" replace />;
    }
  }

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
                <Route path="practice/sheet/:sheetId" element={<SheetDetail />} />
                <Route path="practice/:id" element={<PracticeSolve />} />
                <Route path="submissions" element={<MySubmissions />} />
                <Route path="submissions/:id" element={<SubmissionDetail />} />
                <Route path="leaderboard" element={<GlobalLeaderboard />} />
                <Route path="profile/leetcode" element={<LeetCodeProfile />} />
                <Route path="profile/codeforces" element={<CodeforcesProfile />} />
                <Route path="profile/codechef" element={<CodeChefProfile />} />
                <Route path="*" element={<NotFound />} />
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

import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AuthLayout } from './components/layout/AuthLayout';
import { StudentLayout } from './components/layout/StudentLayout';
import { Loader } from './components/ui/Loader';
import { ThemeProvider } from './contexts/ThemeContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

function lazyNamed<T extends Record<string, any>>(loader: () => Promise<T>, key: keyof T) {
  return lazy(() => loader().then((m) => ({ default: m[key] })));
}

const StudentLogin = lazyNamed(() => import('./pages/auth/StudentLogin'), 'StudentLogin');
const Signup = lazyNamed(() => import('./pages/auth/Signup'), 'Signup');
const LandingPage = lazyNamed(() => import('./pages/LandingPage'), 'LandingPage');
const StudentDashboard = lazyNamed(() => import('./pages/student/StudentDashboard'), 'StudentDashboard');
const StudentContests = lazyNamed(() => import('./pages/student/StudentContests'), 'StudentContests');
const ContestOverview = lazyNamed(() => import('./pages/student/ContestOverview'), 'ContestOverview');
const ContestArena = lazyNamed(() => import('./pages/student/ContestArena'), 'ContestArena');
const LiveLeaderboard = lazyNamed(() => import('./pages/student/LiveLeaderboard'), 'LiveLeaderboard');
const PracticeArchive = lazyNamed(() => import('./pages/student/PracticeArchive'), 'PracticeArchive');
const PracticeSolve = lazyNamed(() => import('./pages/student/PracticeSolve'), 'PracticeSolve');
const MySubmissions = lazyNamed(() => import('./pages/student/MySubmissions'), 'MySubmissions');
const SubmissionDetail = lazyNamed(() => import('./pages/student/SubmissionDetail'), 'SubmissionDetail');
const GlobalLeaderboard = lazyNamed(() => import('./pages/student/GlobalLeaderboard'), 'GlobalLeaderboard');
const LeetCodeProfile = lazyNamed(() => import('./pages/student/LeetCodeProfile'), 'LeetCodeProfile');
const CodeforcesProfile = lazyNamed(() => import('./pages/student/CodeforcesProfile'), 'CodeforcesProfile');
const CodeChefProfile = lazyNamed(() => import('./pages/student/CodeChefProfile'), 'CodeChefProfile');
const SheetDetail = lazyNamed(() => import('./pages/student/SheetDetail'), 'SheetDetail');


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
            </Suspense>
          </Router>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;

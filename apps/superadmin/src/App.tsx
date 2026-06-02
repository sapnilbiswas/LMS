import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthLayout } from './components/layout/AuthLayout';
import { SuperLayout } from './components/layout/SuperLayout';
import { SuperLogin } from './pages/auth/SuperLogin';
import { SuperDashboard } from './pages/super/SuperDashboard';
import { CollegesList } from './pages/super/CollegesList';
import { CollegeDetail } from './pages/super/CollegeDetail';
import { GlobalProblemBank } from './pages/super/GlobalProblemBank';
import { ProblemEditor } from './pages/super/ProblemEditor';
import { StudentsList } from './pages/super/StudentsList';
import { StudentProfile } from './pages/super/StudentProfile';
import { AdminsList } from './pages/super/AdminsList';
import { GlobalContests } from './pages/super/GlobalContests';
import { Loader } from './components/ui/Loader';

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
      </Router>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;

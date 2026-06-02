import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  Code2, 
  Terminal, 
  Cpu, 
  ShieldCheck, 
  Trophy, 
  ArrowRight, 
  Sparkles,
  Zap,
  GraduationCap
} from 'lucide-react';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#070b16] text-white flex flex-col justify-between grid-bg relative overflow-hidden">
      
      {/* Decorative glowing gradient backdrops */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary-container rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-tertiary/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Navigation header */}
      <header className="sticky top-0 z-50 flex justify-between items-center px-8 h-20 bg-[#070b16]/80  border-b border-[#1f2937]/50 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-primary to-primary-container rounded-xl shadow-lg">
            <Code2 size={24} className="text-white" />
          </div>
          <span className="font-extrabold text-2xl tracking-tight bg-gradient-to-r from-white via-gray-200 to-gray-500 bg-clip-text text-transparent">
            AlgoNexus
          </span>
        </div>
        
        <div className="flex items-center gap-3">
          {user ? (
            <Link 
              to={user.role === 'SUPER_ADMIN' ? '/super' : user.role === 'ADMIN' ? '/admin' : '/app'}
              className="bg-primary hover:bg-primary-container text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-md shadow-primary/20 flex items-center gap-1.5"
            >
              Enter Workspace <ArrowRight size={16} />
            </Link>
          ) : (
            <>
              <Link 
                to="/auth/login"
                className="bg-[#111827] border border-[#2d3748] hover:bg-[#1f2937] text-white px-4 py-2 rounded-xl font-bold transition-all text-xs sm:text-sm"
              >
                Student Login
              </Link>
              <Link 
                to="/auth/admin-login"
                className="bg-tertiary hover:bg-tertiary/80 text-white px-4 py-2 rounded-xl font-bold transition-all shadow-md text-xs sm:text-sm"
              >
                Admin Login
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero section */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-8 py-12 flex flex-col justify-center gap-16 z-10">
        
        {/* Pitch Title */}
        <div className="text-center space-y-6 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary-container border border-primary px-4 py-1.5 rounded-full text-xs font-bold tracking-wider text-primary-container uppercase animate-bounce">
            <Sparkles size={14} /> The Next-Gen Online Judge LMS
          </div>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-none text-white">
            Level Up Your <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-primary-container via-[#3b82f6] to-tertiary bg-clip-text text-transparent">
              Coding Capabilities
            </span>
          </h1>
          <p className="text-gray-400 text-lg sm:text-xl font-medium leading-relaxed">
            A comprehensive, multi-tenant coding platform designed for universities and developers. Solve LeetCode-style problems, compile code in real-time, and run live hackathons.
          </p>
        </div>

        {/* Portals Split Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto w-full">
          
          {/* Student Hub Portal */}
          <div className="bg-[#111827]/75  border border-[#2d3748] rounded-2xl p-8 flex flex-col justify-between hover:border-primary hover:shadow-2xl hover:shadow-primary/5 transition-all group duration-300">
            <div className="space-y-4">
              <div className="w-14 h-14 bg-primary-container border border-primary rounded-2xl flex items-center justify-center text-primary-container group-hover:scale-110 transition-transform">
                <Terminal size={30} />
              </div>
              <h3 className="text-2xl font-extrabold text-white">Student Developer Arena</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Solve coding sets across different languages with real-time testcase analysis. Build active day streaks, track circular difficulty distributions, and compete in live programming contests.
              </p>
            </div>
            
            <div className="mt-8 pt-6 border-t border-[#2d3748]/50 flex flex-col sm:flex-row gap-3">
              {user && user.role === 'STUDENT' ? (
                <Link 
                  to="/app"
                  className="flex-1 py-3.5 bg-primary hover:bg-primary-container text-center rounded-xl font-bold flex justify-center items-center gap-1.5 transition-all shadow-md shadow-primary/10 text-white"
                >
                  Enter Dashboard <ArrowRight size={16} />
                </Link>
              ) : (
                <>
                  <Link 
                    to="/auth/login"
                    className="flex-1 py-3.5 bg-primary hover:bg-primary-container text-center rounded-xl font-bold transition-all shadow-md shadow-primary/10 text-white"
                  >
                    Student Login
                  </Link>
                  <Link 
                    to="/auth/signup"
                    className="flex-1 py-3.5 bg-[#1f2937]/80 hover:bg-[#2d3748] border border-[#334155] text-center rounded-xl font-bold transition-all text-white"
                  >
                    Register Account
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Admin Institution Portal */}
          <div className="bg-[#111827]/75  border border-[#2d3748] rounded-2xl p-8 flex flex-col justify-between hover:border-tertiary/40 hover:shadow-2xl hover:shadow-tertiary/5 transition-all group duration-300">
            <div className="space-y-4">
              <div className="w-14 h-14 bg-tertiary/10 border border-tertiary/20 rounded-2xl flex items-center justify-center text-tertiary group-hover:scale-110 transition-transform">
                <GraduationCap size={30} />
              </div>
              <h3 className="text-2xl font-extrabold text-white">Institution Admin Portal</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Create college classrooms, author proprietary problems, upload S3-backed testcase parameters, run live code assessments, and monitor concurrent student evaluation logs in real-time.
              </p>
            </div>
            
            <div className="mt-8 pt-6 border-t border-[#2d3748]/50 flex">
              {user && user.role === 'ADMIN' ? (
                <Link 
                  to="/admin"
                  className="w-full py-3.5 bg-tertiary hover:bg-tertiary/80 text-center rounded-xl font-bold flex justify-center items-center gap-1.5 transition-all shadow-md shadow-tertiary/10 text-white"
                >
                  Enter Admin Panel <ArrowRight size={16} />
                </Link>
              ) : (
                <Link 
                  to="/auth/admin-login"
                  className="w-full py-3.5 bg-tertiary hover:bg-tertiary/80 text-center rounded-xl font-bold transition-all shadow-md shadow-tertiary/10 text-white"
                >
                  College Admin Sign In
                </Link>
              )}
            </div>
          </div>

        </div>

        {/* Feature stats strip */}
        <div className="border-t border-[#1f2937]/50 pt-12 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto w-full text-center">
          <div>
            <span className="text-3xl font-extrabold text-white">4,000+</span>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mt-1">Evaluations Daily</p>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-white">3666</span>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mt-1">Admin Port Ready</p>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-white">4000</span>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mt-1">Student Port Ready</p>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-white">99.9%</span>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mt-1">System Uptime</p>
          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="py-8 border-t border-[#1f2937]/30 text-center text-xs text-gray-600">
        &copy; {new Date().getFullYear()} AlgoNexus. Powered by Node.js, React, Tailwind, and Supabase.
      </footer>

    </div>
  );
}

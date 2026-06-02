import { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { 
  LogOut, 
  LayoutDashboard, 
  Code2, 
  Trophy, 
  User, 
  Clock,
  Award,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export function StudentLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const isArena = location.pathname.includes('/arena');
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-background text-on-background overflow-hidden relative">
      {/* Sleek Sidebar matching Theme */}
      {!isArena && (
        <aside className={`shrink-0 bg-surface border-r border-outline-variant flex flex-col justify-between h-screen sticky top-0 z-50 shadow-sm transition-all duration-300 ${isCollapsed ? 'w-20' : 'w-68'}`}>
        
        {/* Branding & Logo */}
        <div className="p-6 border-b border-outline-variant flex items-center justify-between gap-3 overflow-hidden">
          <div className="flex items-center gap-3">
            <div className="p-2 shrink-0 bg-surface-container-highest border border-outline-variant rounded-xl flex items-center justify-center">
              <Code2 className="text-primary" size={24} />
            </div>
            {!isCollapsed && <span className="font-headline-sm font-bold tracking-tight text-primary truncate">AlgoNexus</span>}
          </div>
        </div>

        {/* Dynamic Navigation Items */}
        <nav className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto overflow-x-hidden">
          <NavLink 
            to="/app" 
            end
            title={isCollapsed ? "Dashboard" : undefined}
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-body-md ${
                isActive 
                  ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20' 
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
              } ${isCollapsed ? 'justify-center' : ''}`
            }
          >
            <LayoutDashboard size={20} className="shrink-0" />
            {!isCollapsed && <span className="truncate">Dashboard</span>}
          </NavLink>

          <NavLink 
            to="/app/practice" 
            title={isCollapsed ? "Practice" : undefined}
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-body-md ${
                isActive 
                  ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20' 
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
              } ${isCollapsed ? 'justify-center' : ''}`
            }
          >
            <Code2 size={20} className="shrink-0" />
            {!isCollapsed && <span className="truncate">Practice</span>}
          </NavLink>

          <NavLink 
            to="/app/contests" 
            title={isCollapsed ? "Contests" : undefined}
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-body-md ${
                isActive 
                  ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20' 
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
              } ${isCollapsed ? 'justify-center' : ''}`
            }
          >
            <Trophy size={20} className="shrink-0" />
            {!isCollapsed && <span className="truncate">Contests</span>}
          </NavLink>

          <NavLink 
            to="/app/leaderboard" 
            title={isCollapsed ? "Leaderboard" : undefined}
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-body-md ${
                isActive 
                  ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20' 
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
              } ${isCollapsed ? 'justify-center' : ''}`
            }
          >
            <Award size={20} className="shrink-0" />
            {!isCollapsed && <span className="truncate">Leaderboard</span>}
          </NavLink>

          <NavLink 
            to="/app/submissions" 
            title={isCollapsed ? "My Submissions" : undefined}
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-body-md ${
                isActive 
                  ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20' 
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
              } ${isCollapsed ? 'justify-center' : ''}`
            }
          >
            <Clock size={20} className="shrink-0" />
            {!isCollapsed && <span className="truncate">My Submissions</span>}
          </NavLink>

          <NavLink 
            to="/app/profile" 
            title={isCollapsed ? "My Profile" : undefined}
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-body-md ${
                isActive 
                  ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20' 
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
              } ${isCollapsed ? 'justify-center' : ''}`
            }
          >
            <User size={20} className="shrink-0" />
            {!isCollapsed && <span className="truncate">My Profile</span>}
          </NavLink>
        </nav>

        {/* Bottom Actions & User Card */}
        <div className="flex flex-col">
          {/* Toggle Sidebar Button */}
          <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="flex items-center justify-center py-3 bg-surface hover:bg-surface-container-high text-on-surface-variant transition-colors border-t border-outline-variant"
            title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          </button>

          {/* User Card */}
          <div className="p-4 border-t border-outline-variant flex flex-col gap-3 bg-surface-container-lowest">
            <div className={`flex items-center ${isCollapsed ? 'justify-center p-2' : 'gap-3 px-3 py-2'} bg-surface-container-low rounded-xl border border-outline-variant`}>
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt="Avatar" className="w-10 h-10 rounded-full object-cover shrink-0 ring-2 ring-primary" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-10 h-10 flex items-center justify-center bg-primary-container text-on-primary-container rounded-full shrink-0 ring-2 ring-primary">
                  <User size={20} />
                </div>
              )}
              {!isCollapsed && (
                <div className="flex flex-col min-w-0">
                  <span className="font-body-sm font-bold truncate text-on-surface">{user?.name || 'Student'}</span>
                  <span className="text-[10px] font-bold text-primary tracking-widest uppercase truncate">STUDENT</span>
                </div>
              )}
            </div>

            <div className={`flex ${isCollapsed ? 'flex-col' : ''} gap-2`}>
              <button 
                onClick={toggleTheme}
                className="flex items-center justify-center gap-2 flex-1 py-2.5 bg-surface-container hover:bg-surface-container-high rounded-xl transition-colors font-bold text-sm text-on-surface"
                title="Toggle Theme"
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button 
                onClick={handleLogout} 
                className="flex items-center justify-center gap-2 flex-1 py-2.5 text-error hover:bg-error-container hover:text-on-error-container rounded-xl transition-colors font-bold text-sm"
                title="Logout"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </div>
      </aside>
      )}

      {/* Main Content Area */}
      <main className="flex-1 h-screen overflow-hidden flex flex-col min-h-0 relative z-10">
        <div className="flex-1 overflow-hidden min-h-0 bg-transparent">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
